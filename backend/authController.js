const bcrypt = require('bcrypt');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
require('dotenv').config();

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

    res.status(201).json(result.rows[0]);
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
      `SELECT id, first_name, last_name, email, phone, avatar_url, password_hash FROM users WHERE email = $1`,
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

    const token = jwt.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
        );

        res.json({
        token,
        user: {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          phone: user.phone,
          avatar_url: user.avatar_url,
        }
        });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}

  
async function getMe(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, first_name, last_name, email, phone, avatar_url FROM users WHERE id = $1`,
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

async function updateMe(req, res) {
  const first_name = String(req.body.first_name || '').trim();
  const last_name = String(req.body.last_name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const avatarProvided = Object.prototype.hasOwnProperty.call(req.body, 'avatar_url');
  const rawAvatar = req.body.avatar_url;
  const avatarUrl = typeof rawAvatar === 'string' && rawAvatar.startsWith('/uploads/') && !rawAvatar.includes('..')
    ? rawAvatar
    : null;

  if (!first_name || !last_name) {
    return res.status(400).json({ error: 'First name and last name are required' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET first_name = $1, last_name = $2, phone = $3,
           avatar_url = CASE WHEN $4 THEN $5 ELSE avatar_url END,
           updated_at = NOW()
       WHERE id = $6
       RETURNING id, first_name, last_name, email, phone, avatar_url`,
      [first_name, last_name, phone || null, avatarProvided, avatarUrl, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('updateMe failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { register, login, getMe, updateMe };