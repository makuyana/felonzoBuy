const { Pool } = require('pg');
require('dotenv').config();
const { loadImages } = require('./media');
const { notify } = require('./notify');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function saveListing(req, res) {
  const listingId = req.body.listing_id;
  if (!listingId) {
    return res.status(400).json({ error: 'listing_id is required' });
  }
  try {
    const listing = await pool.query(`SELECT id, seller_id, title FROM listings WHERE id = $1`, [listingId]);
    if (listing.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    const inserted = await pool.query(
      `INSERT INTO saved_items (user_id, listing_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, listing_id) DO NOTHING
       RETURNING id`,
      [req.user.id, listingId]
    );
    if (inserted.rows.length && Number(listing.rows[0].seller_id) !== Number(req.user.id)) {
      await notify(pool, listing.rows[0].seller_id, {
        kind: 'save',
        title: 'Someone saved your listing',
        body: listing.rows[0].title,
        href: `/listing/${listingId}`,
      });
    }
    res.status(201).json({ saved: true });
  } catch (err) {
    console.error('saveListing failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function unsaveListing(req, res) {
  try {
    await pool.query(`DELETE FROM saved_items WHERE user_id = $1 AND listing_id = $2`, [
      req.user.id,
      req.params.listingId,
    ]);
    res.json({ saved: false });
  } catch (err) {
    console.error('unsaveListing failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function getSaved(req, res) {
  try {
    const result = await pool.query(
      `SELECT l.*
       FROM saved_items s
       JOIN listings l ON l.id = s.listing_id
       WHERE s.user_id = $1
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    res.json(await loadImages(pool, result.rows, req));
  } catch (err) {
    console.error('getSaved failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { saveListing, unsaveListing, getSaved };
