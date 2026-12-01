const { loadImages } = require('./media');
const pool = require('./db');

async function getPublicProfile(req, res) {
  try {
    const userResult = await pool.query(
      `SELECT id, first_name, last_name, avatar_url, handle, bio,
              CASE WHEN show_location THEN location ELSE NULL END AS location,
              created_at, show_location,
              (id_review_status = 'approved' AND face_match_status = 'passed') AS verified,
              (phone_verified_at IS NOT NULL) AS phone_verified
       FROM users WHERE id = $1 AND account_status IS DISTINCT FROM 'deleted'`,
      [req.params.id]
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    const counts = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'active')::int AS active_count,
         COUNT(*) FILTER (WHERE status = 'sold')::int AS sold_count
       FROM listings WHERE seller_id = $1`,
      [req.params.id]
    );
    const rating = await pool.query(
      `SELECT COUNT(*)::int AS count, COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS average
       FROM reviews WHERE seller_id = $1`,
      [req.params.id]
    );
    const active = await pool.query(
      `SELECT * FROM listings WHERE seller_id = $1 AND status = 'active' ORDER BY created_at DESC`,
      [req.params.id]
    );
    const sold = await pool.query(
      `SELECT * FROM listings WHERE seller_id = $1 AND status = 'sold' ORDER BY updated_at DESC`,
      [req.params.id]
    );
    const reviews = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, r.listing_id,
              reviewer.first_name AS reviewer_first_name,
              l.title AS listing_title
       FROM reviews r
       JOIN users reviewer ON reviewer.id = r.reviewer_id
       LEFT JOIN listings l ON l.id = r.listing_id
       WHERE r.seller_id = $1
       ORDER BY r.created_at DESC`,
      [req.params.id]
    );

    res.json({
      user: userResult.rows[0],
      active_count: counts.rows[0].active_count,
      sold_count: counts.rows[0].sold_count,
      rating: {
        count: rating.rows[0].count,
        average: Number(rating.rows[0].average),
      },
      listings: await loadImages(pool, active.rows, req),
      sold: await loadImages(pool, sold.rows, req),
      reviews: reviews.rows,
    });
  } catch (err) {
    console.error('getPublicProfile failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { getPublicProfile };
