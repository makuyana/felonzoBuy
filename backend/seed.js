/**
 * Demo accounts and listings. Safe to run again: it skips if the demo seller exists.
 * Does not print DATABASE_URL.
 */
const bcrypt = require('bcrypt');
const pool = require('./db');

const PASSWORD = 'DemoPass1';

const USERS = [
  { first_name: 'Thabo', last_name: 'Nkosi', email: 'thabo.demo@felonzo.test', phone: '0821110001', handle: 'thabodemo', location: 'Johannesburg' },
  { first_name: 'Lerato', last_name: 'Mokoena', email: 'lerato.demo@felonzo.test', phone: '0821110002', handle: 'leratodemo', location: 'Pretoria' },
];

const LISTINGS = [
  { seller: 0, title: 'Demo · Cast-iron grate', description: 'Demo listing. A small grate from a hearth, solid and clean.', price: 450, category: 'Home', location: 'Johannesburg', kind: 'item', condition: 'used' },
  { seller: 0, title: 'Demo · City bicycle', description: 'Demo listing. Single speed, rides well, needs a new bell.', price: 1800, category: 'Sports', location: 'Johannesburg', kind: 'item', condition: 'used' },
  { seller: 1, title: 'Demo · Leak repair', description: 'Demo service. Call-out in Pretoria east. Price is a starting rate.', price: 350, category: 'Plumbing', location: 'Pretoria', kind: 'service', unit: 'from' },
  { seller: 1, title: 'Demo · Maths tutoring', description: 'Demo service. High-school maths, one hour at your kitchen table.', price: 200, category: 'Tutoring', location: 'Pretoria', kind: 'service', unit: 'hour' },
];

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log('DATABASE_URL is not set');
    process.exit(1);
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query(`SELECT id FROM users WHERE email = $1`, [USERS[0].email]);
    if (existing.rows.length) {
      await client.query('ROLLBACK');
      console.log('demo data already present');
      return;
    }
    const hash = await bcrypt.hash(PASSWORD, 10);
    const ids = [];
    for (const person of USERS) {
      const inserted = await client.query(
        `INSERT INTO users (first_name, last_name, email, phone, password_hash, handle, location, terms_version, terms_accepted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, '2026-12-01', NOW())
         RETURNING id`,
        [person.first_name, person.last_name, person.email, person.phone, hash, person.handle, person.location]
      );
      ids.push(inserted.rows[0].id);
    }
    for (const item of LISTINGS) {
      await client.query(
        `INSERT INTO listings (seller_id, title, description, price, category, location, condition, listing_kind, price_unit)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [ids[item.seller], item.title, item.description, item.price, item.category, item.location, item.condition || 'used', item.kind, item.unit || 'fixed']
      );
    }
    await client.query('COMMIT');
    console.log('demo users and listings ready');
    console.log('password: DemoPass1');
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch { /* already aborted */ }
    if (err.code === '23505') {
      console.log('demo data already present');
      return;
    }
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('seed failed:', err.code || 'error');
  process.exit(1);
});
