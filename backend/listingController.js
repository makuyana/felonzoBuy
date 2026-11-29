const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function createListing(req, res) {
  const { title, description, price, category, location, condition } = req.body;
  const seller_id = req.user.id;

  if (!title || !price) {
    return res.status(400).json({ error: 'Title and price are required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO listings (seller_id, title, description, price, category, location, condition)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [seller_id, title, description, price, category, location, condition]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}


async function getListings(req, res) {
  try {
    const result = await pool.query(
      `SELECT * FROM listings WHERE status = 'active' ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function  getListingById(req, res) {
    try {
        const {id} = req.params;

        const queryText = `SELECT * FROM listings WHERE id = $1`
    
        const result = await pool.query(queryText, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        res.status(200).json(result.rows[0]);
    }catch (error) {
        console.error('Error in getting Listing:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}

async function deleteListing(req, res) {

    try {
        const {id} = req.params;

        const queryText = `SELECT * FROM listings WHERE id = $1`

        const result = await pool.query(queryText, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        const listings = result.rows[0];

        if (listings.seller_id !== req.user.id) {
            return res.status(403).json({ error: 'You are not allowed to delete this listing' });
        }

        await pool.query(`DELETE FROM listings WHERE id = $1`, [id]);

        res.status(200).json({ message: 'Listing deleted successfully' });

    } catch (error) {
    console.error('Error in deleteListing:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
    
async function updateListing(req, res) {
  try {
    const { id } = req.params;
    const { title, description, price } = req.body;

    const result = await pool.query(`SELECT * FROM listings WHERE id = $1`, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const listing = result.rows[0];

    if (listing.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'You are not allowed to update this listing' });
    }

    const updateResult = await pool.query(
      `UPDATE listings
       SET title = $1, description = $2, price = $3
       WHERE id = $4
       RETURNING *`,
      [title, description, price, id]
    );

    res.status(200).json(updateResult.rows[0]);
  } catch (error) {
    console.error('Error in updateListing:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { createListing, getListings, getListingById, deleteListing, updateListing};