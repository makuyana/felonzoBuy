const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});


async function createReview(req, res) {
  try {
    const { listing_id, rating, comment } = req.body;
    const reviewer_id = req.user.id;

    if (!listing_id || !rating) {
      return res.status(400).json({ error: 'listing_id and rating are required' });
    }

    const listingResult = await pool.query(`SELECT * FROM listings WHERE id = $1`, [listing_id]);

    if (listingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const seller_id = listingResult.rows[0].seller_id;

    if (seller_id === reviewer_id) {
      return res.status(400).json({ error: 'You cannot review your own listing' });
    }

    const existing = await pool.query(
      `SELECT * FROM reviews WHERE reviewer_id = $1 AND listing_id = $2`,
      [reviewer_id, listing_id]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'You already reviewed this listing' });
    }

    const result = await pool.query(
      `INSERT INTO reviews (reviewer_id, seller_id, listing_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [reviewer_id, seller_id, listing_id, rating, comment]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error in createReview:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}


async function getListingReviews(req, res) {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM reviews WHERE listing_id = $1 ORDER BY created_at DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function  getSellerReviews(req, res) {
    const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM reviews WHERE seller_id = $1 ORDER BY created_at DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { createReview, getListingReviews, getSellerReviews };