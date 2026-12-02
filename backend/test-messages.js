/**
 * Two-user message round trip.
 * Usage: DATABASE_URL=... JWT_SECRET=test node test-messages.js
 * Never prints the connection URL.
 */
const http = require('http');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.PORT = process.env.PORT || '3099';

const { Pool } = require('pg');

function request(method, path, { token, body } = {}) {
  const payload = body ? JSON.stringify(body) : null;
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: Number(process.env.PORT),
        path,
        method,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = text ? JSON.parse(text) : null;
          } catch {
            json = { raw: text };
          }
          resolve({ status: res.statusCode, json });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log('SKIP no DATABASE_URL');
    process.exit(0);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const stamp = Date.now();
  require('./index');
  await new Promise((resolve) => setTimeout(resolve, 200));

  try {
    const aReg = await request('POST', '/register', {
      body: {
        first_name: 'Ada',
        last_name: 'Sender',
        email: `ada${stamp}@test.com`,
        phone: '0820000001',
        password: 'password1',
        accept_terms: true,
      },
    });
    const bReg = await request('POST', '/register', {
      body: {
        first_name: 'Bea',
        last_name: 'Receiver',
        email: `bea${stamp}@test.com`,
        phone: '0820000002',
        password: 'password1',
        accept_terms: true,
      },
    });
    if (aReg.status !== 201 || bReg.status !== 201) {
      throw new Error(`register failed ${aReg.status} ${bReg.status}`);
    }

    const aLogin = await request('POST', '/login', {
      body: { email: `ada${stamp}@test.com`, password: 'password1' },
    });
    const bLogin = await request('POST', '/login', {
      body: { email: `bea${stamp}@test.com`, password: 'password1' },
    });
    const aToken = aLogin.json.token;
    const bToken = bLogin.json.token;
    const aId = aLogin.json.user.id;
    const bId = bLogin.json.user.id;

    const listing = await pool.query(
      `INSERT INTO listings (seller_id, title, description, price, category, location, condition)
       VALUES ($1, 'Test bike', 'Red', 100, 'Sports', 'Cape Town', 'used')
       RETURNING id`,
      [bId]
    );
    const listingId = listing.rows[0].id;

    const older = await pool.query(
      `INSERT INTO conversations (listing_id, buyer_id, seller_id) VALUES ($1, $2, $3) RETURNING id`,
      [listingId, aId, bId]
    );
    await pool.query(`DROP INDEX IF EXISTS conversations_pair_unique`);
    const newer = await pool.query(
      `INSERT INTO conversations (listing_id, buyer_id, seller_id) VALUES ($1, $2, $3) RETURNING id`,
      [listingId, bId, aId]
    );
    await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, 'old thread')`,
      [older.rows[0].id, aId]
    );

    const sent = await request('POST', '/messages', {
      token: aToken,
      body: { conversation_id: newer.rows[0].id, content: 'Hello Bea', listing_id: listingId },
    });
    if (sent.status !== 201) throw new Error(`send failed ${sent.status} ${JSON.stringify(sent.json)}`);
    if (Number(sent.json.conversation_id) !== Number(older.rows[0].id)) {
      throw new Error(`message landed on ${sent.json.conversation_id}, expected canonical ${older.rows[0].id}`);
    }

    const inbox = await request('GET', '/conversations', { token: bToken });
    if (inbox.status !== 200 || !Array.isArray(inbox.json)) {
      throw new Error(`inbox failed ${inbox.status}`);
    }
    const thread = inbox.json.find((row) => Number(row.other_user_id) === Number(aId));
    if (!thread) throw new Error('Bea cannot see the conversation');
    if (!String(thread.last_message).includes('Hello Bea')) {
      throw new Error(`Bea preview is ${thread.last_message}`);
    }

    const read = await request('GET', `/conversations/${thread.id}/messages`, { token: bToken });
    if (read.status !== 200) throw new Error(`read failed ${read.status} ${JSON.stringify(read.json)}`);
    const hello = (read.json.messages || []).some((row) => row.content === 'Hello Bea');
    if (!hello) throw new Error('Bea cannot read Hello Bea');

    const reply = await request('POST', '/messages', {
      token: bToken,
      body: { conversation_id: thread.id, content: 'Hello Ada' },
    });
    if (reply.status !== 201) throw new Error(`reply failed ${reply.status}`);

    const adaRead = await request('GET', `/conversations/${older.rows[0].id}/messages`, { token: aToken });
    const back = (adaRead.json.messages || []).some((row) => row.content === 'Hello Ada');
    if (!back) throw new Error('Ada cannot see the reply');

    console.log('PASS two-user message round trip');
  } finally {
    await pool.query(
      `DELETE FROM messages WHERE sender_id IN (
         SELECT id FROM users WHERE email IN ($1, $2)
       )`,
      [`ada${stamp}@test.com`, `bea${stamp}@test.com`]
    ).catch(() => {});
    await pool.query(`DELETE FROM users WHERE email IN ($1, $2)`, [
      `ada${stamp}@test.com`,
      `bea${stamp}@test.com`,
    ]).catch(() => {});
    await pool.end();
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('FAIL', err.message || err);
  process.exit(1);
});
