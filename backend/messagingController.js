const { absoluteUrl, preferThumb } = require('./media');
const { notify } = require('./notify');
const pool = require('./db');

function sameId(left, right) {
  return Number(left) === Number(right);
}

async function isBlocked(a, b) {
  const result = await pool.query(
    `SELECT 1 FROM blocks
     WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)
     LIMIT 1`,
    [a, b]
  );
  return result.rows.length > 0;
}

async function publicUser(id) {
  const result = await pool.query(
    `SELECT id, first_name, last_name, avatar_url, handle,
            (id_review_status = 'approved' AND face_match_status = 'passed') AS verified
     FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function listingCard(req, listingId) {
  if (!listingId) return null;
  const result = await pool.query(
    `SELECT l.id, l.title, l.price, l.price_unit, l.status,
            (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY position ASC, id ASC LIMIT 1) AS image
     FROM listings l WHERE l.id = $1`,
    [listingId]
  );
  const row = result.rows[0];
  if (!row) return null;
  return { ...row, image: absoluteUrl(req, row.image) };
}

async function findPair(a, b) {
  const result = await pool.query(
    `SELECT * FROM conversations
     WHERE LEAST(buyer_id, seller_id) = LEAST($1::int, $2::int)
       AND GREATEST(buyer_id, seller_id) = GREATEST($1::int, $2::int)
     ORDER BY (
       SELECT created_at FROM messages WHERE conversation_id = conversations.id
       ORDER BY created_at DESC LIMIT 1
     ) DESC NULLS LAST, id ASC
     LIMIT 1`,
    [a, b]
  );
  return result.rows[0] || null;
}

async function findOrCreatePair(a, b, listingId) {
  const existing = await findPair(a, b);
  if (existing) {
    if (listingId) {
      await pool.query(`UPDATE conversations SET listing_id = $1 WHERE id = $2`, [listingId, existing.id]);
      existing.listing_id = listingId;
    }
    return existing;
  }
  try {
    const inserted = await pool.query(
      `INSERT INTO conversations (listing_id, buyer_id, seller_id, buyer_read_at)
       VALUES ($1, $2, $3, NOW()) RETURNING *`,
      [listingId || null, a, b]
    );
    return inserted.rows[0];
  } catch (err) {
    if (err.code === '23505') return findPair(a, b);
    throw err;
  }
}

async function assertCanMessage(senderId, recipientId) {
  if (sameId(senderId, recipientId)) {
    const error = new Error('You cannot message yourself');
    error.status = 400;
    throw error;
  }
  if (await isBlocked(senderId, recipientId)) {
    const error = new Error('This conversation is not available');
    error.status = 403;
    throw error;
  }
  const policy = await pool.query(`SELECT message_policy FROM users WHERE id = $1`, [recipientId]);
  const mode = policy.rows[0]?.message_policy || 'anyone';
  if (mode === 'nobody') {
    const error = new Error('This person is not taking messages');
    error.status = 403;
    throw error;
  }
  if (mode === 'existing') {
    const existing = await findPair(senderId, recipientId);
    if (!existing) {
      const error = new Error('This person only hears from people they already talk to');
      error.status = 403;
      throw error;
    }
  }
}

async function startConversation(req, res) {
  try {
    const { listing_id } = req.body;
    if (!listing_id) return res.status(400).json({ error: 'listing_id is required' });

    const listingResult = await pool.query(`SELECT * FROM listings WHERE id = $1`, [listing_id]);
    if (listingResult.rows.length === 0) return res.status(404).json({ message: 'Listing not found' });
    const listing = listingResult.rows[0];
    if (sameId(listing.seller_id, req.user.id)) {
      return res.status(400).json({ error: 'You cannot start a conversation on your own listing' });
    }

    await assertCanMessage(req.user.id, listing.seller_id);
    const existing = await findPair(req.user.id, listing.seller_id);
    const other = await publicUser(listing.seller_id);
    const card = await listingCard(req, listing.id);
    if (existing) {
      return res.json({ ...existing, draft: false, other_user: other, listing: card });
    }
    return res.json({ id: null, draft: true, other_user: other, listing: card });
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) console.error('startConversation failed:', error.code || 'error');
    res.status(status).json({ error: error.status ? error.message : 'Internal server error' });
  }
}

async function sendMessage(req, res) {
  try {
    const content = String(req.body.content || '').trim();
    const listingId = req.body.listing_id || null;
    let conversationId = req.body.conversation_id;

    if (!content) return res.status(400).json({ error: 'content is required' });

    let conversation;
    if (conversationId) {
      const found = await pool.query(`SELECT * FROM conversations WHERE id = $1`, [conversationId]);
      if (found.rows.length === 0) return res.status(404).json({ message: 'conversation not found' });
      conversation = found.rows[0];
      if (!sameId(conversation.buyer_id, req.user.id) && !sameId(conversation.seller_id, req.user.id)) {
        return res.status(403).json({ error: 'You are not part of this conversation' });
      }
      const canonical = await findPair(conversation.buyer_id, conversation.seller_id);
      if (canonical) conversation = canonical;
      conversationId = conversation.id;
    } else {
      const otherId = req.body.other_user_id;
      if (!otherId) return res.status(400).json({ error: 'conversation_id or other_user_id is required' });
      await assertCanMessage(req.user.id, otherId);
      conversation = await findOrCreatePair(req.user.id, otherId, listingId);
      conversationId = conversation.id;
    }

    const otherId = sameId(conversation.buyer_id, req.user.id) ? conversation.seller_id : conversation.buyer_id;
    if (await isBlocked(req.user.id, otherId)) {
      return res.status(403).json({ error: 'This conversation is not available' });
    }

    const result = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, content, listing_id, kind)
       VALUES ($1, $2, $3, $4, 'text')
       RETURNING *`,
      [conversationId, req.user.id, content, listingId]
    );
    if (listingId) {
      await pool.query(`UPDATE conversations SET listing_id = $1 WHERE id = $2`, [listingId, conversationId]);
    }
    const sender = await publicUser(req.user.id);
    await notify(pool, otherId, {
      kind: 'message',
      title: sender ? `${sender.first_name} ${sender.last_name}` : 'New message',
      body: content.slice(0, 140),
      href: `/conversations/${conversationId}`,
    });
    res.status(201).json({ ...result.rows[0], conversation_id: conversationId });
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) console.error('sendMessage failed:', error.code || 'error');
    res.status(status).json({ error: error.status ? error.message : 'Internal server error' });
  }
}

async function getConversations(req, res) {
  try {
    const result = await pool.query(
      `SELECT
          c.id,
          c.listing_id,
          c.buyer_id,
          c.seller_id,
          c.created_at,
          c.buyer_read_at,
          c.seller_read_at,
          l.title AS listing_title,
          l.price AS listing_price,
          l.price_unit AS listing_price_unit,
          CASE WHEN c.buyer_id = $1::int THEN c.seller_id ELSE c.buyer_id END AS other_user_id,
          CASE
            WHEN c.buyer_id = $1::int THEN seller.first_name || ' ' || seller.last_name
            ELSE buyer.first_name || ' ' || buyer.last_name
          END AS other_user_name,
          CASE WHEN c.buyer_id = $1::int THEN seller.avatar_url ELSE buyer.avatar_url END AS other_avatar_url,
          CASE
            WHEN c.buyer_id = $1::int THEN (seller.id_review_status = 'approved' AND seller.face_match_status = 'passed')
            ELSE (buyer.id_review_status = 'approved' AND buyer.face_match_status = 'passed')
          END AS other_verified
       FROM conversations c
       LEFT JOIN listings l ON l.id = c.listing_id
       JOIN users buyer ON buyer.id = c.buyer_id
       JOIN users seller ON seller.id = c.seller_id
       WHERE (c.buyer_id = $1::int OR c.seller_id = $1::int)
         AND NOT EXISTS (
           SELECT 1 FROM blocks b
           WHERE (b.blocker_id = $1::int AND b.blocked_id = CASE WHEN c.buyer_id = $1::int THEN c.seller_id ELSE c.buyer_id END)
              OR (b.blocked_id = $1::int AND b.blocker_id = CASE WHEN c.buyer_id = $1::int THEN c.seller_id ELSE c.buyer_id END)
         )
       ORDER BY c.created_at DESC
       LIMIT 40`,
      [req.user.id]
    );
    const ids = result.rows.map((row) => Number(row.id));
    const listingIds = result.rows.map((row) => Number(row.listing_id)).filter(Number.isFinite);
    const empty = { rows: [] };
    const [lasts, unreads, images] = ids.length
      ? await Promise.all([
          pool.query(
            `SELECT DISTINCT ON (conversation_id) conversation_id, content, kind, created_at
             FROM messages WHERE conversation_id = ANY($1::int[])
             ORDER BY conversation_id, created_at DESC`,
            [ids]
          ),
          pool.query(
            `SELECT m.conversation_id, COUNT(*)::int AS n
             FROM messages m
             JOIN conversations c ON c.id = m.conversation_id
             WHERE m.conversation_id = ANY($1::int[])
               AND m.sender_id <> $2::int
               AND m.created_at > COALESCE(
                 CASE WHEN c.buyer_id = $2::int THEN c.buyer_read_at ELSE c.seller_read_at END,
                 TIMESTAMP '1970-01-01'
               )
             GROUP BY m.conversation_id`,
            [ids, req.user.id]
          ),
          listingIds.length
            ? pool.query(
                `SELECT DISTINCT ON (listing_id) listing_id, url
                 FROM listing_images WHERE listing_id = ANY($1::int[])
                 ORDER BY listing_id, position ASC, id ASC`,
                [listingIds]
              )
            : empty,
        ])
      : [empty, empty, empty];
    const lastMap = new Map(lasts.rows.map((row) => [String(row.conversation_id), row]));
    const unreadMap = new Map(unreads.rows.map((row) => [String(row.conversation_id), row.n]));
    const imageMap = new Map(images.rows.map((row) => [String(row.listing_id), preferThumb(absoluteUrl(req, row.url))]));
    const rows = result.rows.map((row) => {
      const last = lastMap.get(String(row.id));
      const preview = last
        ? last.kind === 'offer'
          ? `Offer · ${last.content}`
          : last.content
        : null;
      return {
        id: row.id,
        listing_id: row.listing_id,
        buyer_id: row.buyer_id,
        seller_id: row.seller_id,
        created_at: row.created_at,
        listing_title: row.listing_title,
        listing_price: row.listing_price,
        listing_price_unit: row.listing_price_unit,
        other_user_id: row.other_user_id,
        other_user_name: row.other_user_name,
        other_avatar_url: row.other_avatar_url,
        other_verified: row.other_verified,
        listing_image: imageMap.get(String(row.listing_id)) || null,
        last_message: preview,
        last_message_at: last ? last.created_at : null,
        unread_count: unreadMap.get(String(row.id)) || 0,
      };
    });
    rows.sort((a, b) => new Date(b.last_message_at || 0) - new Date(a.last_message_at || 0));
    const byPair = new Map();
    for (const row of rows) {
      const low = Math.min(Number(row.buyer_id), Number(row.seller_id));
      const high = Math.max(Number(row.buyer_id), Number(row.seller_id));
      const key = `${low}:${high}`;
      const previous = byPair.get(key);
      if (!previous) byPair.set(key, row);
    }
    res.json([...byPair.values()]);
  } catch (error) {
    console.error('getConversations failed:', error.code || 'error');
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function getConversationMessages(req, res) {
  try {
    const { id } = req.params;
    const found = await pool.query(`SELECT * FROM conversations WHERE id = $1`, [id]);
    if (found.rows.length === 0) return res.status(404).json({ message: 'conversation not found' });
    let conversation = found.rows[0];
    if (!sameId(conversation.buyer_id, req.user.id) && !sameId(conversation.seller_id, req.user.id)) {
      return res.status(403).json({ error: 'You are not part of this conversation' });
    }
    const canonical = await findPair(conversation.buyer_id, conversation.seller_id);
    if (canonical) conversation = canonical;

    await pool.query(
      `UPDATE conversations
       SET buyer_read_at = CASE WHEN buyer_id = $2::int THEN NOW() ELSE buyer_read_at END,
           seller_read_at = CASE WHEN seller_id = $2::int THEN NOW() ELSE seller_read_at END
       WHERE id = $1`,
      [conversation.id, req.user.id]
    );

    const messagesResult = await pool.query(
      `SELECT m.*,
              o.amount AS offer_amount,
              o.counter_amount AS offer_counter_amount,
              o.status AS offer_status,
              o.buyer_id AS offer_buyer_id,
              o.seller_id AS offer_seller_id,
              o.listing_id AS offer_listing_id,
              o.order_id AS offer_order_id,
              offerer.first_name AS offer_buyer_name,
              li.title AS listing_title,
              li.price AS listing_price,
              li.price_unit AS listing_price_unit,
              (SELECT url FROM listing_images WHERE listing_id = li.id ORDER BY position ASC, id ASC LIMIT 1) AS listing_image
       FROM messages m
       LEFT JOIN offers o ON o.id = m.offer_id
       LEFT JOIN users offerer ON offerer.id = o.buyer_id
       LEFT JOIN listings li ON li.id = m.listing_id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC`,
      [conversation.id]
    );

    const otherId = sameId(conversation.buyer_id, req.user.id) ? conversation.seller_id : conversation.buyer_id;
    const messages = messagesResult.rows.map((row) => ({
      ...row,
      listing_image: absoluteUrl(req, row.listing_image),
      offer: row.offer_id
        ? {
            id: row.offer_id,
            amount: row.offer_amount,
            counter_amount: row.offer_counter_amount,
            status: row.offer_status,
            buyer_id: row.offer_buyer_id,
            seller_id: row.offer_seller_id,
            listing_id: row.offer_listing_id,
            order_id: row.offer_order_id,
            buyer_name: row.offer_buyer_name,
          }
        : null,
      listing: row.listing_id
        ? {
            id: row.listing_id,
            title: row.listing_title,
            price: row.listing_price,
            price_unit: row.listing_price_unit,
            image: absoluteUrl(req, row.listing_image),
          }
        : null,
    }));

    res.json({
      conversation_id: conversation.id,
      messages,
      other_user: await publicUser(otherId),
      listing: await listingCard(req, conversation.listing_id),
    });
  } catch (error) {
    console.error('getConversationMessages failed:', error.code || 'error');
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  startConversation,
  sendMessage,
  getConversations,
  getConversationMessages,
  findOrCreatePair,
  assertCanMessage,
  pool,
};
