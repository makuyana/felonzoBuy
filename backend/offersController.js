const { notify } = require('./notify');
const { findOrCreatePair, assertCanMessage } = require('./messagingController');
const pool = require('./db');

function money(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 99999999) return null;
  return Math.round(amount * 100) / 100;
}

async function createOffer(req, res) {
  const listingId = req.body.listing_id;
  const amount = money(req.body.amount);
  if (!listingId || amount == null) {
    return res.status(400).json({ error: 'A listing and an amount in rand are required' });
  }
  try {
    const listingResult = await pool.query(`SELECT * FROM listings WHERE id = $1`, [listingId]);
    if (listingResult.rows.length === 0) return res.status(404).json({ message: 'Listing not found' });
    const listing = listingResult.rows[0];
    if (Number(listing.seller_id) === Number(req.user.id)) {
      return res.status(400).json({ error: 'You cannot offer on your own listing' });
    }
    await assertCanMessage(req.user.id, listing.seller_id);
    const conversation = await findOrCreatePair(req.user.id, listing.seller_id, listing.id);
    const offer = await pool.query(
      `INSERT INTO offers (conversation_id, listing_id, buyer_id, seller_id, amount)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [conversation.id, listing.id, req.user.id, listing.seller_id, amount]
    );
    const row = offer.rows[0];
    await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, content, listing_id, kind, offer_id)
       VALUES ($1, $2, $3, $4, 'offer', $5)`,
      [conversation.id, req.user.id, `Offer of R ${amount}`, listing.id, row.id]
    );
    await pool.query(`UPDATE conversations SET listing_id = $1 WHERE id = $2`, [listing.id, conversation.id]);
    await notify(pool, listing.seller_id, {
      kind: 'offer',
      title: 'New offer',
      body: `${listing.title} · R ${amount}`,
      href: `/conversations/${conversation.id}`,
    });
    res.status(201).json({ offer: row, conversation_id: conversation.id });
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('createOffer failed:', err.code || 'error');
    res.status(status).json({ error: err.status ? err.message : 'Something went wrong' });
  }
}

async function loadOffer(id, userId) {
  const result = await pool.query(`SELECT * FROM offers WHERE id = $1`, [id]);
  const offer = result.rows[0];
  if (!offer) return { error: { status: 404, message: 'Offer not found' } };
  if (Number(offer.buyer_id) !== Number(userId) && Number(offer.seller_id) !== Number(userId)) {
    return { error: { status: 403, message: 'You are not part of this offer' } };
  }
  return { offer };
}

async function declineOffer(req, res) {
  try {
    const { offer, error } = await loadOffer(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (!['pending', 'countered'].includes(offer.status)) {
      return res.status(400).json({ error: 'This offer is already closed' });
    }
    const updated = await pool.query(
      `UPDATE offers SET status = 'declined', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [offer.id]
    );
    const other = Number(offer.buyer_id) === Number(req.user.id) ? offer.seller_id : offer.buyer_id;
    await notify(pool, other, {
      kind: 'offer',
      title: 'Offer declined',
      body: 'The offer was declined',
      href: `/conversations/${offer.conversation_id}`,
    });
    res.json(updated.rows[0]);
  } catch (err) {
    console.error('declineOffer failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function counterOffer(req, res) {
  const amount = money(req.body.amount);
  if (amount == null) return res.status(400).json({ error: 'Enter a counter amount' });
  try {
    const { offer, error } = await loadOffer(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (Number(offer.seller_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Only the seller can counter' });
    }
    if (offer.status !== 'pending' && offer.status !== 'countered') {
      return res.status(400).json({ error: 'This offer is already closed' });
    }
    const updated = await pool.query(
      `UPDATE offers SET status = 'countered', counter_amount = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [amount, offer.id]
    );
    await notify(pool, offer.buyer_id, {
      kind: 'offer',
      title: 'Counter offer',
      body: `R ${amount}`,
      href: `/conversations/${offer.conversation_id}`,
    });
    res.json(updated.rows[0]);
  } catch (err) {
    console.error('counterOffer failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function acceptOffer(req, res) {
  try {
    const { offer, error } = await loadOffer(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    const sellerAccepts = offer.status === 'pending' && Number(offer.seller_id) === Number(req.user.id);
    const buyerAcceptsCounter = offer.status === 'countered' && Number(offer.buyer_id) === Number(req.user.id);
    if (!sellerAccepts && !buyerAcceptsCounter) {
      return res.status(400).json({ error: 'This offer cannot be accepted now' });
    }
    if (offer.order_id) return res.json(offer);

    const price = buyerAcceptsCounter ? offer.counter_amount : offer.amount;
    const order = await pool.query(
      `INSERT INTO orders (listing_id, seller_id, buyer_id, price, status, offer_id)
       VALUES ($1, $2, $3, $4, 'pending_payment', $5) RETURNING *`,
      [offer.listing_id, offer.seller_id, offer.buyer_id, price, offer.id]
    );
    await pool.query(`UPDATE listings SET status = 'reserved', updated_at = NOW() WHERE id = $1 AND status = 'active'`, [
      offer.listing_id,
    ]);
    const updated = await pool.query(
      `UPDATE offers SET status = 'accepted', order_id = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [order.rows[0].id, offer.id]
    );
    await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, content, listing_id, kind)
       VALUES ($1, $2, $3, $4, 'system')`,
      [offer.conversation_id, req.user.id, 'Offer accepted. The buyer can check out.', offer.listing_id]
    );
    await notify(pool, offer.buyer_id, {
      kind: 'offer',
      title: 'Offer accepted',
      body: 'Checkout is open',
      href: `/orders/${order.rows[0].id}`,
    });
    res.json({ ...updated.rows[0], order: order.rows[0] });
  } catch (err) {
    console.error('acceptOffer failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function listOffers(req, res) {
  try {
    const result = await pool.query(
      `SELECT o.*, l.title AS listing_title
       FROM offers o
       JOIN listings l ON l.id = o.listing_id
       WHERE o.buyer_id = $1 OR o.seller_id = $1
       ORDER BY o.updated_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('listOffers failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { createOffer, acceptOffer, declineOffer, counterOffer, listOffers };
