require('dotenv').config();
const { Pool } = require('pg');

const TABLES = [
  'users',
  'listings',
  'conversations',
  'messages',
  'reviews',
  'listing_images',
  'saved_items',
  'orders',
  'offers',
  'notifications',
  'listing_views',
  'blocks',
  'reports',
  'addresses',
  'phone_codes',
  'verification_files',
  'liveness_frames',
];

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log('connected: no');
    console.log('DATABASE_URL is not set');
    process.exit(1);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    await pool.query('SELECT 1');
    console.log('connected: yes');

    const result = await pool.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
      [TABLES]
    );
    const present = new Set(result.rows.map((row) => row.table_name));

    for (const name of TABLES) {
      console.log(`${name}: ${present.has(name) ? 'exists' : 'missing'}`);
    }
  } catch (err) {
    console.log('connected: no');
    console.log(`error: ${err.code || 'connection failed'}`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
