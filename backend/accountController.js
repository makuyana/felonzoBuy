const bcrypt = require('bcrypt');
const pool = require('./db');

const USER_FIELDS = `id, first_name, last_name, email, phone, avatar_url, handle,
  verification_status, phone_verified_at, id_document_type, id_review_status, face_match_status,
  bank_name, bank_account_type, bank_account_last4, bank_review_status,
  notify_messages, notify_offers, notify_orders, show_location, message_policy,
  payout_holder, payout_bank, payout_account, account_status, bio, location, created_at`;

function cleanHandle(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20);
}

async function changePassword(req, res) {
  const current = String(req.body.current_password || '');
  const next = String(req.body.new_password || '');
  if (next.length < 8) return res.status(400).json({ error: 'Use at least 8 characters' });
  try {
    const result = await pool.query(`SELECT password_hash FROM users WHERE id = $1`, [req.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Account not found' });
    const match = await bcrypt.compare(current, result.rows[0].password_hash);
    if (!match) return res.status(400).json({ error: 'Current password is wrong' });
    const password_hash = await bcrypt.hash(next, 10);
    await pool.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
      password_hash,
      req.user.id,
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('changePassword failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function deleteAccount(req, res) {
  const password = String(req.body.password || '');
  try {
    const result = await pool.query(`SELECT password_hash FROM users WHERE id = $1`, [req.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Account not found' });
    const match = await bcrypt.compare(password, result.rows[0].password_hash);
    if (!match) return res.status(400).json({ error: 'Password is wrong' });
    await pool.query(`UPDATE users SET account_status = 'deleted', updated_at = NOW() WHERE id = $1`, [req.user.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('deleteAccount failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function summary(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM listings WHERE seller_id = $1 AND status = 'active') AS listings,
         (SELECT COUNT(*)::int FROM orders WHERE buyer_id = $1) AS purchases,
         (SELECT COUNT(*)::int FROM orders WHERE seller_id = $1) AS sales,
         (SELECT COUNT(*)::int FROM saved_items WHERE user_id = $1) AS saved,
         (SELECT COUNT(*)::int FROM offers WHERE buyer_id = $1 OR seller_id = $1) AS offers,
         (SELECT COUNT(*)::int FROM notifications WHERE user_id = $1 AND read_at IS NULL) AS unread`,
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('summary failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function listAddresses(req, res) {
  try {
    const result = await pool.query(
      `SELECT * FROM addresses WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('listAddresses failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function addAddress(req, res) {
  const line1 = String(req.body.line1 || '').trim();
  if (!line1) return res.status(400).json({ error: 'Street address is required' });
  try {
    const result = await pool.query(
      `INSERT INTO addresses (user_id, label, line1, city, province, postal_code)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        req.user.id,
        String(req.body.label || '').trim() || null,
        line1,
        String(req.body.city || '').trim() || null,
        String(req.body.province || '').trim() || null,
        String(req.body.postal_code || '').trim() || null,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('addAddress failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function deleteAddress(req, res) {
  try {
    await pool.query(`DELETE FROM addresses WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('deleteAddress failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = {
  USER_FIELDS,
  cleanHandle,
  changePassword,
  deleteAccount,
  summary,
  listAddresses,
  addAddress,
  deleteAddress,
};
