require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const sql = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS handle TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS id_document_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS id_review_status VARCHAR(20) NOT NULL DEFAULT 'none';
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_messages BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_offers BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_orders BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS show_location BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS message_policy VARCHAR(20) NOT NULL DEFAULT 'anyone';
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_holder TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_bank TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_account TEXT;

UPDATE users
SET handle = 'user' || id
WHERE handle IS NULL OR btrim(handle) = '';

CREATE UNIQUE INDEX IF NOT EXISTS users_handle_unique ON users (lower(handle));

ALTER TABLE listings ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE conversations ALTER COLUMN listing_id DROP NOT NULL;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS kind VARCHAR(20) NOT NULL DEFAULT 'text';
ALTER TABLE messages ADD COLUMN IF NOT EXISTS offer_id INTEGER;

WITH ranked AS (
  SELECT id,
         LEAST(buyer_id, seller_id) AS low,
         GREATEST(buyer_id, seller_id) AS high,
         ROW_NUMBER() OVER (
           PARTITION BY LEAST(buyer_id, seller_id), GREATEST(buyer_id, seller_id)
           ORDER BY (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = conversations.id) DESC, id ASC
         ) AS rn
  FROM conversations
)
UPDATE messages m
SET conversation_id = keeper.id
FROM ranked dup
JOIN ranked keeper
  ON keeper.low = dup.low AND keeper.high = dup.high AND keeper.rn = 1
WHERE m.conversation_id = dup.id AND dup.rn > 1;

DELETE FROM conversations c
USING (
  SELECT id FROM (
    SELECT id,
           ROW_NUMBER() OVER (
             PARTITION BY LEAST(buyer_id, seller_id), GREATEST(buyer_id, seller_id)
             ORDER BY (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = conversations.id) DESC, id ASC
           ) AS rn
    FROM conversations
  ) ranked
  WHERE rn > 1
) gone
WHERE c.id = gone.id;

DELETE FROM messages
WHERE conversation_id IN (SELECT id FROM conversations WHERE buyer_id = seller_id);

DELETE FROM conversations WHERE buyer_id = seller_id;

DELETE FROM conversations c
WHERE NOT EXISTS (SELECT 1 FROM messages m WHERE m.conversation_id = c.id);

CREATE UNIQUE INDEX IF NOT EXISTS conversations_pair_unique
  ON conversations (LEAST(buyer_id, seller_id), GREATEST(buyer_id, seller_id));

CREATE TABLE IF NOT EXISTS offers (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER REFERENCES conversations(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  buyer_id INTEGER NOT NULL REFERENCES users(id),
  seller_id INTEGER NOT NULL REFERENCES users(id),
  amount NUMERIC(10, 2) NOT NULL,
  counter_amount NUMERIC(10, 2),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  order_id INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS status VARCHAR(30);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS offer_id INTEGER;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_carrier VARCHAR(40);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dispute_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS released_at TIMESTAMP;
UPDATE orders SET status = 'released' WHERE status IS NULL;
ALTER TABLE orders ALTER COLUMN status SET DEFAULT 'pending_payment';

CREATE TABLE IF NOT EXISTS listing_views (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  viewer_key TEXT NOT NULL,
  viewed_on DATE NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE (listing_id, viewer_key, viewed_on)
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind VARCHAR(40) NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  href TEXT,
  read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS phone_codes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blocks (
  id SERIAL PRIMARY KEY,
  blocker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'conversations' AND column_name = 'buyer_read_at'
  ) THEN
    ALTER TABLE conversations ADD COLUMN buyer_read_at TIMESTAMP;
    ALTER TABLE conversations ADD COLUMN seller_read_at TIMESTAMP;
    UPDATE conversations SET buyer_read_at = NOW(), seller_read_at = NOW();
  END IF;
END $$;

ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_version TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS terms_version TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMP;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS details TEXT;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS evidence_url TEXT;

ALTER TABLE users ADD COLUMN IF NOT EXISTS id_document_type VARCHAR(30);
ALTER TABLE users ADD COLUMN IF NOT EXISTS id_document_back_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS selfie_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS face_match_status VARCHAR(20) NOT NULL DEFAULT 'none';
ALTER TABLE users ADD COLUMN IF NOT EXISTS popia_consent_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_account_type VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_account_number TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_account_last4 VARCHAR(4);
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_letter_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_review_status VARCHAR(20) NOT NULL DEFAULT 'none';

CREATE TABLE IF NOT EXISTS verification_files (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  path TEXT NOT NULL UNIQUE,
  kind VARCHAR(40) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS liveness_frames (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  prompt TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE users ALTER COLUMN phone TYPE VARCHAR(40);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS disputed_at TIMESTAMP;

CREATE TABLE IF NOT EXISTS disputes (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  opened_by INTEGER NOT NULL REFERENCES users(id),
  reason VARCHAR(40) NOT NULL,
  description TEXT NOT NULL,
  evidence_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS disputes_order_unique ON disputes (order_id);

CREATE INDEX IF NOT EXISTS listings_created_at_idx ON listings (created_at DESC);
CREATE INDEX IF NOT EXISTS listings_seller_idx ON listings (seller_id);
CREATE INDEX IF NOT EXISTS listings_category_idx ON listings (category);
CREATE INDEX IF NOT EXISTS listings_status_created_idx ON listings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS listing_images_listing_idx ON listing_images (listing_id, position, id);
CREATE INDEX IF NOT EXISTS messages_conversation_created_idx ON messages (conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS conversations_buyer_idx ON conversations (buyer_id);
CREATE INDEX IF NOT EXISTS conversations_seller_idx ON conversations (seller_id);
CREATE INDEX IF NOT EXISTS listing_views_listing_idx ON listing_views (listing_id);
CREATE INDEX IF NOT EXISTS offers_listing_idx ON offers (listing_id);
CREATE INDEX IF NOT EXISTS offers_buyer_idx ON offers (buyer_id);
CREATE INDEX IF NOT EXISTS offers_seller_idx ON offers (seller_id);
CREATE INDEX IF NOT EXISTS orders_buyer_idx ON orders (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_seller_idx ON orders (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS saved_user_idx ON saved_items (user_id);

CREATE TABLE IF NOT EXISTS addresses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT,
  line1 TEXT NOT NULL,
  city TEXT,
  province TEXT,
  postal_code TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
`;

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('marketplace tables ready');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('marketplace migration failed:', err.code || 'error');
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
