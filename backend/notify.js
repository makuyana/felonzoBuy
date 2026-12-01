async function notify(pool, userId, note) {
  if (!userId || !note || !note.kind || !note.title) return;
  try {
    const prefs = await pool.query(
      `SELECT notify_messages, notify_offers, notify_orders FROM users WHERE id = $1`,
      [userId]
    );
    const row = prefs.rows[0];
    if (row) {
      if (note.kind === 'message' && row.notify_messages === false) return;
      if (note.kind === 'offer' && row.notify_offers === false) return;
      if (note.kind === 'order' && row.notify_orders === false) return;
    }
    await pool.query(
      `INSERT INTO notifications (user_id, kind, title, body, href) VALUES ($1, $2, $3, $4, $5)`,
      [userId, note.kind, note.title, note.body || null, note.href || null]
    );
  } catch (err) {
    console.error('notify failed:', err.code || 'error');
  }
}

module.exports = { notify };
