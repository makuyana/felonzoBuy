const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function saveListing(req, res) {
  const listingId = req.body.listing_id;
  if (!listingId) {
    return res.status(400).json({ error: 'listing_id is required' });
  }
  try {
    const listing = await pool.query(`SELECT id FROM listings WHERE id = $1`, [listingId]);
    if (listing.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    await pool.query(
      `INSERT INTO saved_items (user_id, listing_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, listing_id) DO NOTHING`,
      [req.user.id, listingId]
    );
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
    const ids = result.rows.map((row) => row.id);
    let images = [];
    if (ids.length) {
      const imageResult = await pool.query(
        `SELECT id, listing_id, url, position FROM listing_images
         WHERE listing_id = ANY($1::int[]) ORDER BY position ASC, id ASC`,
        [ids]
      );
      images = imageResult.rows;
    }
    const grouped = new Map();
    for (const image of images) {
      const list = grouped.get(image.listing_id) || [];
      list.push(image);
      grouped.set(image.listing_id, list);
    }
    res.json(result.rows.map((listing) => ({ ...listing, images: grouped.get(listing.id) || [] })));
  } catch (err) {
    console.error('getSaved failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { saveListing, unsaveListing, getSaved };
