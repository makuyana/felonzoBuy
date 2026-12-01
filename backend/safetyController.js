const pool = require('./db');

async function blockUser(req, res) {
  const blockedId = req.body.user_id;
  if (!blockedId || Number(blockedId) === Number(req.user.id)) {
    return res.status(400).json({ error: 'Choose someone else to block' });
  }
  try {
    await pool.query(
      `INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [req.user.id, blockedId]
    );
    res.status(201).json({ blocked: true });
  } catch (err) {
    console.error('blockUser failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function unblockUser(req, res) {
  try {
    await pool.query(`DELETE FROM blocks WHERE blocker_id = $1 AND blocked_id = $2`, [
      req.user.id,
      req.params.userId,
    ]);
    res.json({ blocked: false });
  } catch (err) {
    console.error('unblockUser failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function listBlocks(req, res) {
  try {
    const result = await pool.query(
      `SELECT b.blocked_id AS id, u.first_name, u.last_name, u.avatar_url, u.handle
       FROM blocks b
       JOIN users u ON u.id = b.blocked_id
       WHERE b.blocker_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('listBlocks failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

const REPORT_REASONS = ['scam', 'fake_item', 'prohibited', 'harassment', 'other'];

async function reportUser(req, res) {
  const reason = String(req.body.reason || '').trim();
  const details = String(req.body.details || '').trim();
  const evidence = req.body.evidence_url;
  if (!REPORT_REASONS.includes(reason)) return res.status(400).json({ error: 'Choose a reason' });
  if (details.length < 8) return res.status(400).json({ error: 'Add a few details' });
  if (!req.body.user_id && !req.body.listing_id) {
    return res.status(400).json({ error: 'Choose a person or a listing' });
  }
  const evidenceUrl = typeof evidence === 'string' && evidence.startsWith('/uploads/') && !evidence.includes('..')
    ? evidence
    : null;
  try {
    await pool.query(
      `INSERT INTO reports (reporter_id, target_user_id, listing_id, reason, details, evidence_url)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [req.user.id, req.body.user_id || null, req.body.listing_id || null, reason, details, evidenceUrl]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('reportUser failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { blockUser, unblockUser, listBlocks, reportUser };
