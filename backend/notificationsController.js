const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function listNotifications(req, res) {
  try {
    const result = await pool.query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 80`,
      [req.user.id]
    );
    const unread = result.rows.filter((row) => !row.read_at).length;
    res.json({ unread, items: result.rows });
  } catch (err) {
    console.error('listNotifications failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function markNotificationsRead(req, res) {
  try {
    const id = req.body.id;
    if (id) {
      await pool.query(
        `UPDATE notifications SET read_at = NOW() WHERE id = $1 AND user_id = $2 AND read_at IS NULL`,
        [id, req.user.id]
      );
    } else {
      await pool.query(
        `UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND read_at IS NULL`,
        [req.user.id]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('markNotificationsRead failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { listNotifications, markNotificationsRead };
