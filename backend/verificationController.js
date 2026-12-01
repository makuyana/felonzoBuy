const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function testCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function startPhone(req, res) {
  const phone = String(req.body.phone || '').trim();
  if (phone.length < 8) return res.status(400).json({ error: 'Enter a phone number' });
  try {
    const code = testCode();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    await pool.query(`DELETE FROM phone_codes WHERE user_id = $1`, [req.user.id]);
    await pool.query(
      `INSERT INTO phone_codes (user_id, phone, code, expires_at) VALUES ($1, $2, $3, $4)`,
      [req.user.id, phone, code, expires]
    );
    res.json({
      mode: 'test',
      phone,
      test_code: code,
      note: 'Test mode. A real SMS provider plugs in here later. The code expires in 10 minutes.',
    });
  } catch (err) {
    console.error('startPhone failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function confirmPhone(req, res) {
  const code = String(req.body.code || '').trim();
  try {
    const result = await pool.query(
      `SELECT * FROM phone_codes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [req.user.id]
    );
    const row = result.rows[0];
    if (!row || row.code !== code || new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'That code is not valid' });
    }
    await pool.query(
      `UPDATE users
       SET phone = $1, phone_verified_at = NOW(), verification_status = 'verified', updated_at = NOW()
       WHERE id = $2`,
      [row.phone, req.user.id]
    );
    await pool.query(`DELETE FROM phone_codes WHERE user_id = $1`, [req.user.id]);
    res.json({ verified: true, mode: 'test' });
  } catch (err) {
    console.error('confirmPhone failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function submitId(req, res) {
  const url = req.body.url;
  if (typeof url !== 'string' || !url.startsWith('/uploads/') || url.includes('..')) {
    return res.status(400).json({ error: 'Upload an ID document first' });
  }
  try {
    await pool.query(
      `UPDATE users SET id_document_url = $1, id_review_status = 'pending', updated_at = NOW() WHERE id = $2`,
      [url, req.user.id]
    );
    res.json({ id_review_status: 'pending' });
  } catch (err) {
    console.error('submitId failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { startPhone, confirmPhone, submitId };
