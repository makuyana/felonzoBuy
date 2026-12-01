const bcrypt = require('bcrypt');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const { USER_FIELDS, cleanHandle } = require('./accountController');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function register(req, res) {
  const { first_name, last_name, email, phone, password } = req.body;

  if (!first_name || !last_name || !email || !password) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const password_hash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (first_name, last_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, first_name, last_name, email`,
      [first_name, last_name, email, phone, password_hash]
    );
    const created = result.rows[0];
    const slug = String(email).split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'user';
    await pool.query(`UPDATE users SET handle = $1 WHERE id = $2`, [`${slug}${created.id}`, created.id]);

    res.status(201).json({ ...created, handle: `${slug}${created.id}` });
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Something went wrong' });
  }
}


async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Missing email or password' });
  }

  try {
    const result = await pool.query(
      `SELECT ${USER_FIELDS}, password_hash FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (user.account_status === 'deleted') {
      return res.status(403).json({ error: 'This account has been deleted' });
    }

    const token = jwt.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
        );

        res.json({
        token,
        user: publicUser(user)
        });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}

  
async function getMe(req, res) {
  try {
    const result = await pool.query(
      `SELECT ${USER_FIELDS} FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('getMe failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

function publicUser(user) {
  const { password_hash, ...safe } = user;
  return safe;
}

async function updateMe(req, res) {
  const first_name = String(req.body.first_name || '').trim();
  const last_name = String(req.body.last_name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const avatarProvided = Object.prototype.hasOwnProperty.call(req.body, 'avatar_url');
  const rawAvatar = req.body.avatar_url;
  const avatarUrl = typeof rawAvatar === 'string' && rawAvatar.startsWith('/uploads/') && !rawAvatar.includes('..')
    ? rawAvatar
    : null;
  const handleProvided = Object.prototype.hasOwnProperty.call(req.body, 'handle');
  const handle = cleanHandle(req.body.handle);
  const bool = (key, fallbackColumn) => {
    if (!Object.prototype.hasOwnProperty.call(req.body, key)) return null;
    return Boolean(req.body[key]);
  };
  const messagePolicy = ['anyone', 'existing', 'nobody'].includes(req.body.message_policy)
    ? req.body.message_policy
    : null;

  if (!first_name || !last_name) {
    return res.status(400).json({ error: 'First name and last name are required' });
  }
  if (handleProvided && handle.length < 3) {
    return res.status(400).json({ error: 'Handle needs at least 3 letters or numbers' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET first_name = $1, last_name = $2, phone = $3,
           avatar_url = CASE WHEN $4 THEN $5 ELSE avatar_url END,
           handle = CASE WHEN $6 THEN $7 ELSE handle END,
           notify_messages = COALESCE($8::boolean, notify_messages),
           notify_offers = COALESCE($9::boolean, notify_offers),
           notify_orders = COALESCE($10::boolean, notify_orders),
           show_location = COALESCE($11::boolean, show_location),
           message_policy = COALESCE($12::text, message_policy),
           payout_holder = CASE WHEN $13 THEN $14 ELSE payout_holder END,
           payout_bank = CASE WHEN $13 THEN $15 ELSE payout_bank END,
           payout_account = CASE WHEN $13 THEN $16 ELSE payout_account END,
           updated_at = NOW()
       WHERE id = $17
       RETURNING ${USER_FIELDS}`,
      [
        first_name,
        last_name,
        phone || null,
        avatarProvided,
        avatarUrl,
        handleProvided,
        handle,
        bool('notify_messages'),
        bool('notify_offers'),
        bool('notify_orders'),
        bool('show_location'),
        messagePolicy,
        Object.prototype.hasOwnProperty.call(req.body, 'payout_bank'),
        String(req.body.payout_holder || '').trim() || null,
        String(req.body.payout_bank || '').trim() || null,
        String(req.body.payout_account || '').trim() || null,
        req.user.id,
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'That handle is taken' });
    console.error('updateMe failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { register, login, getMe, updateMe };