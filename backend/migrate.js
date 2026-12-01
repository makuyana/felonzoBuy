require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const createUsersTable = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  password_hash TEXT NOT NULL,
  profile_image TEXT,
  verification_status VARCHAR(50) DEFAULT 'unverified',
  account_status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
`;

pool.query(createUsersTable, (err) => {
  if (err) {
    console.error('users migration failed:', err.code || 'error');
    process.exitCode = 1;
  } else {
    console.log('users table ready');
  }
  pool.end();
});