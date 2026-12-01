const { notify } = require('./notify');
const { assertNoCardData, startCheckout, providers } = require('./payments');
const { absoluteUrl } = require('./media');
const pool = require('./db');
const { TERMS_VERSION } = require('./terms');

const FLOW = {
  pending_payment: ['paid_held', 'cancelled'],
  paid_held: ['shipped', 'disputed'],
  shipped: ['delivered', 'disputed'],
  delivered: ['released', 'disputed'],
  released: [],
  disputed: [],
  cancelled: [],
};

async function present(req, order) {
  const listing = await pool.query(
    `SELECT l.id, l.title, l.price, l.status,
            (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY position ASC, id ASC LIMIT 1) AS image,
            seller.first_name AS seller_first_name, seller.last_name AS seller_last_name,
            buyer.first_name AS buyer_first_name, buyer.last_name AS buyer_last_name
     FROM listings l
     JOIN users seller ON seller.id = $2
     JOIN users buyer ON buyer.id = $3
     WHERE l.id = $1`,
    [order.listing_id, order.seller_id, order.buyer_id]
  );
  const row = listing.rows[0] || null;
  let dispute = null;
  try {
    const disputeResult = await pool.query(`SELECT * FROM disputes WHERE order_id = $1`, [order.id]);
    dispute = disputeResult.rows[0] || null;
  } catch (err) {
    if (err.code !== '42P01') throw err;
  }
  return {
    ...order,
    dispute,
    providers: Object.values(providers).map((item) => ({ id: item.id, name: item.name, ready: item.ready })),
    mode: 'test',
    listing: row ? { ...row, image: absoluteUrl(req, row.image) } : null,
  };
}

async function loadOrder(id, userId) {
  const result = await pool.query(`SELECT * FROM orders WHERE id = $1`, [id]);
  const order = result.rows[0];
  if (!order) return { error: { status: 404, message: 'Order not found' } };
  const mine = Number(order.buyer_id) === Number(userId) || Number(order.seller_id) === Number(userId);
  if (!mine) return { error: { status: 403, message: 'You are not part of this order' } };
  return { order };
}

function canMove(order, next) {
  return (FLOW[order.status] || []).includes(next);
}

async function createOrder(req, res) {
  const listingId = req.body.listing_id;
  if (!listingId) return res.status(400).json({ error: 'listing_id is required' });
  try {
    const listingResult = await pool.query(`SELECT * FROM listings WHERE id = $1`, [listingId]);
    if (listingResult.rows.length === 0) return res.status(404).json({ message: 'Listing not found' });
    const listing = listingResult.rows[0];
    if (Number(listing.seller_id) === Number(req.user.id)) {
      return res.status(400).json({ error: 'You cannot buy your own listing' });
    }
    if (listing.status !== 'active') {
      return res.status(400).json({ error: 'This listing is not available' });
    }
    const order = await pool.query(
      `INSERT INTO orders (listing_id, seller_id, buyer_id, price, status)
       VALUES ($1, $2, $3, $4, 'pending_payment') RETURNING *`,
      [listing.id, listing.seller_id, req.user.id, listing.price]
    );
    await pool.query(`UPDATE listings SET status = 'reserved', updated_at = NOW() WHERE id = $1`, [listing.id]);
    await notify(pool, listing.seller_id, {
      kind: 'order',
      title: 'New order',
      body: listing.title,
      href: `/orders/${order.rows[0].id}`,
    });
    res.status(201).json(await present(req, order.rows[0]));
  } catch (err) {
    console.error('createOrder failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function listOrders(req, res) {
  try {
    const role = req.query.role === 'seller' ? 'seller' : 'buyer';
    const column = role === 'seller' ? 'seller_id' : 'buyer_id';
    const result = await pool.query(
      `SELECT o.*, l.title
       FROM orders o
       JOIN listings l ON l.id = o.listing_id
       WHERE o.${column} = $1
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('listOrders failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function getOrder(req, res) {
  try {
    const { order, error } = await loadOrder(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    res.json(await present(req, order));
  } catch (err) {
    console.error('getOrder failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function payOrder(req, res) {
  try {
    assertNoCardData(req.body);
    const { order, error } = await loadOrder(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (Number(order.buyer_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Only the buyer pays' });
    }
    if (!canMove(order, 'paid_held')) return res.status(400).json({ error: 'This order is not waiting for payment' });
    if (!req.body.accept_terms) {
      return res.status(400).json({ error: 'Accept the terms and safety policy before paying' });
    }
    const checkout = await startCheckout({ order, method: req.body.method || 'test' });
    const updated = await pool.query(
      `UPDATE orders
       SET status = 'paid_held', paid_at = NOW(), terms_version = $2, terms_accepted_at = NOW()
       WHERE id = $1 RETURNING *`,
      [order.id, TERMS_VERSION]
    );
    await notify(pool, order.seller_id, {
      kind: 'order',
      title: 'Payment held',
      body: `Reference ${checkout.reference}. Ship when you are ready.`,
      href: `/orders/${order.id}`,
    });
    res.json({ ...(await present(req, updated.rows[0])), checkout });
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('payOrder failed:', err.code || 'error');
    res.status(status).json({ error: err.status ? err.message : 'Something went wrong' });
  }
}

async function shipOrder(req, res) {
  const carrier = String(req.body.carrier || '').trim();
  const tracking = String(req.body.tracking_code || '').trim();
  if (!carrier) return res.status(400).json({ error: 'Choose a courier' });
  if (!tracking) return res.status(400).json({ error: 'Add a tracking code' });
  try {
    const { order, error } = await loadOrder(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (Number(order.seller_id) !== Number(req.user.id)) return res.status(403).json({ error: 'Only the seller ships' });
    if (!canMove(order, 'shipped')) return res.status(400).json({ error: 'Payment is not held yet' });
    const updated = await pool.query(
      `UPDATE orders SET status = 'shipped', tracking_carrier = $1, tracking_code = $2, shipped_at = NOW()
       WHERE id = $3 RETURNING *`,
      [carrier, tracking || null, order.id]
    );
    await notify(pool, order.buyer_id, {
      kind: 'order',
      title: 'On the way',
      body: tracking ? `${carrier} · ${tracking}` : carrier,
      href: `/orders/${order.id}`,
    });
    res.json(await present(req, updated.rows[0]));
  } catch (err) {
    console.error('shipOrder failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function deliverOrder(req, res) {
  try {
    const { order, error } = await loadOrder(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (Number(order.seller_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Only the seller marks delivery' });
    }
    if (!canMove(order, 'delivered')) return res.status(400).json({ error: 'This order has not shipped' });
    const updated = await pool.query(
      `UPDATE orders SET status = 'delivered', delivered_at = NOW() WHERE id = $1 RETURNING *`,
      [order.id]
    );
    await notify(pool, order.buyer_id, {
      kind: 'order',
      title: 'Marked delivered',
      body: 'Confirm when you have it, and the seller is paid.',
      href: `/orders/${order.id}`,
    });
    res.json(await present(req, updated.rows[0]));
  } catch (err) {
    console.error('deliverOrder failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function confirmOrder(req, res) {
  try {
    const { order, error } = await loadOrder(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (Number(order.buyer_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Only the buyer confirms delivery' });
    }
    if (!canMove(order, 'released')) return res.status(400).json({ error: 'Delivery is not confirmed yet' });
    const updated = await pool.query(
      `UPDATE orders
       SET status = 'released', confirmed_at = NOW(), released_at = NOW()
       WHERE id = $1 RETURNING *`,
      [order.id]
    );
    await pool.query(`UPDATE listings SET status = 'sold', updated_at = NOW() WHERE id = $1`, [order.listing_id]);
    await notify(pool, order.seller_id, {
      kind: 'order',
      title: 'Payment released',
      body: 'The buyer confirmed delivery.',
      href: `/orders/${order.id}`,
    });
    res.json(await present(req, updated.rows[0]));
  } catch (err) {
    console.error('confirmOrder failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

const DISPUTE_REASONS = {
  not_received: 'Not received',
  not_as_described: 'Not as described',
  damaged: 'Damaged',
  other: 'Other',
};

async function disputeOrder(req, res) {
  const reason = String(req.body.reason || '').trim();
  const description = String(req.body.description || '').trim();
  const evidence = req.body.evidence_url;
  if (!DISPUTE_REASONS[reason]) return res.status(400).json({ error: 'Choose a reason' });
  if (description.length < 8) return res.status(400).json({ error: 'Describe what happened' });
  const evidenceUrl = typeof evidence === 'string' && evidence.startsWith('/uploads/') && !evidence.includes('..')
    ? evidence
    : null;
  try {
    const { order, error } = await loadOrder(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (order.status === 'disputed') return res.status(409).json({ error: 'This order is already disputed' });
    if (!canMove(order, 'disputed')) return res.status(400).json({ error: 'This order cannot be disputed' });
    const existing = await pool.query(`SELECT id FROM disputes WHERE order_id = $1`, [order.id]);
    if (existing.rows.length) return res.status(409).json({ error: 'This order is already disputed' });
    await pool.query(
      `INSERT INTO disputes (order_id, opened_by, reason, description, evidence_url)
       VALUES ($1, $2, $3, $4, $5)`,
      [order.id, req.user.id, reason, description, evidenceUrl]
    );
    const updated = await pool.query(
      `UPDATE orders
       SET status = 'disputed', dispute_reason = $1, disputed_at = NOW()
       WHERE id = $2 RETURNING *`,
      [`${DISPUTE_REASONS[reason]}: ${description}`, order.id]
    );
    const other = Number(order.buyer_id) === Number(req.user.id) ? order.seller_id : order.buyer_id;
    const label = DISPUTE_REASONS[reason];
    try {
      const convo = await pool.query(
        `SELECT id FROM conversations
         WHERE LEAST(buyer_id, seller_id) = LEAST($1::int, $2::int)
           AND GREATEST(buyer_id, seller_id) = GREATEST($1::int, $2::int)`,
        [order.buyer_id, order.seller_id]
      );
      if (convo.rows[0]) {
        await pool.query(
          `INSERT INTO messages (conversation_id, sender_id, content, listing_id, kind)
           VALUES ($1, $2, $3, $4, 'system')`,
          [convo.rows[0].id, req.user.id, `Dispute opened: ${label}. ${description}`, order.listing_id]
        );
      }
    } catch (err) {
      console.error('dispute message failed:', err.code || 'error');
    }
    await notify(pool, other, {
      kind: 'order',
      title: 'Order disputed',
      body: `${label}. Payment stays held.`,
      href: `/orders/${order.id}`,
    });
    res.json(await present(req, updated.rows[0]));
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'This order is already disputed' });
    console.error('disputeOrder failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function cancelOrder(req, res) {
  try {
    const { order, error } = await loadOrder(req.params.id, req.user.id);
    if (error) return res.status(error.status).json({ error: error.message });
    if (Number(order.buyer_id) !== Number(req.user.id)) return res.status(403).json({ error: 'Only the buyer can cancel' });
    if (!canMove(order, 'cancelled')) return res.status(400).json({ error: 'Payment has already been held' });
    const updated = await pool.query(
      `UPDATE orders SET status = 'cancelled' WHERE id = $1 RETURNING *`,
      [order.id]
    );
    await pool.query(
      `UPDATE listings SET status = 'active', updated_at = NOW() WHERE id = $1 AND status = 'reserved'`,
      [order.listing_id]
    );
    res.json(await present(req, updated.rows[0]));
  } catch (err) {
    console.error('cancelOrder failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
  payOrder,
  shipOrder,
  deliverOrder,
  confirmOrder,
  disputeOrder,
  cancelOrder,
};
