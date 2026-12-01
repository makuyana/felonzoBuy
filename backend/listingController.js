const fs = require('fs');
const path = require('path');
const { loadImages, absoluteUrl, preferThumb } = require('./media');
const { scoreListing } = require('./ranking');
const pool = require('./db');

const uploadDir = path.join(__dirname, 'uploads');

function sameUser(left, right) {
  return Number(left) === Number(right);
}

async function attachImages(listings, req) {
  return loadImages(pool, listings, req);
}

const LISTING_SELECT = `
  SELECT l.*,
    u.first_name AS seller_first_name,
    u.last_name AS seller_last_name,
    u.avatar_url AS seller_avatar_url,
    u.handle AS seller_handle,
    (u.id_review_status = 'approved' AND u.face_match_status = 'passed') AS seller_verified,
    (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY position ASC, id ASC LIMIT 1) AS cover,
    (SELECT COUNT(*)::int FROM saved_items s WHERE s.listing_id = l.id) AS save_count,
    (SELECT COUNT(*)::int FROM offers o WHERE o.listing_id = l.id) AS offer_count,
    (SELECT COUNT(*)::int FROM messages m WHERE m.listing_id = l.id) AS message_count,
    (SELECT COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) FROM reviews r WHERE r.seller_id = l.seller_id) AS seller_rating
`;

function cleanImageUrls(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((url) => typeof url === 'string' && url.startsWith('/uploads/') && !url.includes('..'))
    .slice(0, 6);
}

async function insertImages(listingId, urls) {
  for (let position = 0; position < urls.length; position += 1) {
    await pool.query(
      `INSERT INTO listing_images (listing_id, url, position) VALUES ($1, $2, $3)`,
      [listingId, urls[position], position]
    );
  }
}

async function createListing(req, res) {
  const { title, description, price, category, location, condition } = req.body;
  const seller_id = req.user.id;
  const listing_kind = req.body.listing_kind === 'service' ? 'service' : 'item';
  const price_unit = ['fixed', 'from', 'hour'].includes(req.body.price_unit)
    ? req.body.price_unit
    : 'fixed';

  if (!title || !price) {
    return res.status(400).json({ error: 'Title and price are required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO listings (seller_id, title, description, price, category, location, condition, listing_kind, price_unit)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        seller_id,
        title,
        description,
        price,
        category,
        location,
        condition,
        listing_kind,
        listing_kind === 'item' ? 'fixed' : price_unit,
      ]
    );
    const listing = result.rows[0];
    const urls = cleanImageUrls(req.body.image_urls);
    await insertImages(listing.id, urls);
    const [withImages] = await attachImages([listing], req);
    res.status(201).json(withImages);
  } catch (err) {
    console.error('createListing failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

function mapCount(rows, key) {
  return new Map(rows.map((row) => [String(row[key]), Number(row.n ?? row.average ?? 0)]));
}

async function decorateListings(rows, req) {
  if (!rows.length) return [];
  const ids = rows.map((row) => Number(row.id));
  const sellerIds = [...new Set(rows.map((row) => Number(row.seller_id)).filter(Number.isFinite))];
  const [covers, saves, offers, messages, ratings] = await Promise.all([
    pool.query(
      `SELECT DISTINCT ON (listing_id) listing_id, url
       FROM listing_images WHERE listing_id = ANY($1::int[])
       ORDER BY listing_id, position ASC, id ASC`,
      [ids]
    ),
    pool.query(
      `SELECT listing_id, COUNT(*)::int AS n FROM saved_items
       WHERE listing_id = ANY($1::int[]) GROUP BY listing_id`,
      [ids]
    ),
    pool.query(
      `SELECT listing_id, COUNT(*)::int AS n FROM offers
       WHERE listing_id = ANY($1::int[]) GROUP BY listing_id`,
      [ids]
    ),
    pool.query(
      `SELECT listing_id, COUNT(*)::int AS n FROM messages
       WHERE listing_id = ANY($1::int[]) GROUP BY listing_id`,
      [ids]
    ),
    sellerIds.length
      ? pool.query(
          `SELECT seller_id, COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS average
           FROM reviews WHERE seller_id = ANY($1::int[]) GROUP BY seller_id`,
          [sellerIds]
        )
      : Promise.resolve({ rows: [] }),
  ]);
  const coverMap = new Map(covers.rows.map((row) => [String(row.listing_id), preferThumb(absoluteUrl(req, row.url))]));
  const saveMap = mapCount(saves.rows, 'listing_id');
  const offerMap = mapCount(offers.rows, 'listing_id');
  const messageMap = mapCount(messages.rows, 'listing_id');
  const ratingMap = new Map(ratings.rows.map((row) => [String(row.seller_id), Number(row.average)]));
  return rows.map((row) => {
    const cover = coverMap.get(String(row.id)) || null;
    return {
      id: row.id,
      title: row.title,
      price: row.price,
      price_unit: row.price_unit,
      category: row.category,
      location: row.location,
      listing_kind: row.listing_kind,
      condition: row.condition,
      status: row.status,
      created_at: row.created_at,
      view_count: row.view_count,
      seller_id: row.seller_id,
      seller_first_name: row.seller_first_name,
      seller_last_name: row.seller_last_name,
      seller_avatar_url: row.seller_avatar_url,
      seller_verified: row.seller_verified,
      cover,
      images: cover ? [{ url: cover }] : [],
      save_count: saveMap.get(String(row.id)) || 0,
      offer_count: offerMap.get(String(row.id)) || 0,
      message_count: messageMap.get(String(row.id)) || 0,
      seller_rating: ratingMap.get(String(row.seller_id)) || 0,
    };
  });
}

async function getListings(req, res) {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 24, 1), 60);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const params = [];
    let where = `WHERE l.status = 'active'`;
    if (req.query.kind === 'item' || req.query.kind === 'service') {
      params.push(req.query.kind);
      where += ` AND l.listing_kind = $${params.length}`;
    }
    if (typeof req.query.category === 'string' && req.query.category && req.query.category !== 'All') {
      params.push(req.query.category);
      where += ` AND l.category = $${params.length}`;
    }
    const recommended = req.query.sort === 'recommended';
    const windowSize = recommended ? Math.min(offset + limit + 40, 80) : limit;
    const sqlOffset = recommended ? 0 : offset;
    params.push(windowSize, sqlOffset);
    const result = await pool.query(
      `SELECT l.id, l.title, l.price, l.price_unit, l.category, l.location, l.listing_kind,
              l.condition, l.status, l.created_at, l.view_count, l.seller_id,
              u.first_name AS seller_first_name, u.last_name AS seller_last_name,
              u.avatar_url AS seller_avatar_url,
              (u.id_review_status = 'approved' AND u.face_match_status = 'passed') AS seller_verified
       FROM listings l
       JOIN users u ON u.id = l.seller_id
       ${where}
       ORDER BY l.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    let rows = (await decorateListings(result.rows, req)).map((listing) => ({
      ...listing,
      score: scoreListing(listing),
    }));
    if (recommended) {
      rows.sort((a, b) => b.score - a.score || new Date(b.created_at) - new Date(a.created_at));
      rows = rows.slice(offset, offset + limit);
    }
    res.json(rows);
  } catch (err) {
    console.error('getListings failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function getListingById(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `${LISTING_SELECT}
       FROM listings l
       JOIN users u ON u.id = l.seller_id
       WHERE l.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const [listing] = await attachImages(result.rows, req);
    let saved = false;
    if (req.user) {
      const savedResult = await pool.query(
        `SELECT 1 FROM saved_items WHERE user_id = $1 AND listing_id = $2`,
        [req.user.id, id]
      );
      saved = savedResult.rows.length > 0;
    }
    res.status(200).json({ ...listing, saved });
  } catch (error) {
    console.error('getListingById failed:', error.code || 'error');
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function getMyListings(req, res) {
  try {
    const params = [req.user.id];
    let sql = `${LISTING_SELECT} FROM listings l JOIN users u ON u.id = l.seller_id WHERE l.seller_id = $1`;
    if (req.query.kind === 'service' || req.query.kind === 'item') {
      params.push(req.query.kind);
      sql += ` AND l.listing_kind = $${params.length}`;
    }
    sql += ` ORDER BY l.created_at DESC`;
    const result = await pool.query(sql, params);
    res.json(await attachImages(result.rows, req));
  } catch (err) {
    console.error('getMyListings failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function deleteListing(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(`SELECT * FROM listings WHERE id = $1`, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const listing = result.rows[0];
    if (!sameUser(listing.seller_id, req.user.id)) {
      return res.status(403).json({ error: 'You are not allowed to delete this listing' });
    }

    const openOrder = await pool.query(`SELECT 1 FROM orders WHERE listing_id = $1 LIMIT 1`, [id]);
    if (openOrder.rows.length) {
      return res.status(400).json({ error: 'This listing has an order, so it stays on record' });
    }
    const images = await pool.query(`SELECT url FROM listing_images WHERE listing_id = $1`, [id]);
    await pool.query(`UPDATE conversations SET listing_id = NULL WHERE listing_id = $1`, [id]);
    await pool.query(`DELETE FROM offers WHERE listing_id = $1`, [id]);
    await pool.query(`DELETE FROM saved_items WHERE listing_id = $1`, [id]);
    await pool.query(`DELETE FROM reviews WHERE listing_id = $1`, [id]);
    await pool.query(`DELETE FROM listing_images WHERE listing_id = $1`, [id]);
    await pool.query(`DELETE FROM listings WHERE id = $1`, [id]);

    for (const image of images.rows) {
      if (typeof image.url === 'string' && image.url.startsWith('/uploads/')) {
        fs.unlink(path.join(uploadDir, path.basename(image.url)), () => {});
      }
    }

    res.status(200).json({ message: 'Listing deleted successfully' });
  } catch (error) {
    console.error('deleteListing failed:', error.code || 'error');
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function updateListing(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(`SELECT * FROM listings WHERE id = $1`, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const listing = result.rows[0];
    if (!sameUser(listing.seller_id, req.user.id)) {
      return res.status(403).json({ error: 'You are not allowed to update this listing' });
    }

    const title = req.body.title ?? listing.title;
    const description = req.body.description ?? listing.description;
    const price = req.body.price ?? listing.price;
    const category = req.body.category ?? listing.category;
    const location = req.body.location ?? listing.location;
    const listing_kind = req.body.listing_kind === 'service' || req.body.listing_kind === 'item'
      ? req.body.listing_kind
      : listing.listing_kind;
    const price_unit = ['fixed', 'from', 'hour'].includes(req.body.price_unit)
      ? req.body.price_unit
      : listing.price_unit;

    const updateResult = await pool.query(
      `UPDATE listings
       SET title = $1, description = $2, price = $3, category = $4, location = $5,
           listing_kind = $6, price_unit = $7, updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [title, description, price, category, location, listing_kind, listing_kind === 'item' ? 'fixed' : price_unit, id]
    );

    if (Array.isArray(req.body.image_urls)) {
      const urls = cleanImageUrls(req.body.image_urls);
      const previous = await pool.query(`SELECT url FROM listing_images WHERE listing_id = $1`, [id]);
      await pool.query(`DELETE FROM listing_images WHERE listing_id = $1`, [id]);
      await insertImages(id, urls);
      const keep = new Set(urls);
      for (const image of previous.rows) {
        if (typeof image.url === 'string' && image.url.startsWith('/uploads/') && !keep.has(image.url)) {
          fs.unlink(path.join(uploadDir, path.basename(image.url)), () => {});
        }
      }
    }

    const fresh = await pool.query(`${LISTING_SELECT} FROM listings l JOIN users u ON u.id = l.seller_id WHERE l.id = $1`, [id]);
    const [withImages] = await attachImages(fresh.rows, req);
    res.status(200).json(withImages);
  } catch (error) {
    console.error('updateListing failed:', error.code || 'error');
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function markSold(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(`SELECT * FROM listings WHERE id = $1`, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    const listing = result.rows[0];
    if (!sameUser(listing.seller_id, req.user.id)) {
      return res.status(403).json({ error: 'You are not allowed to update this listing' });
    }

    const buyerEmail = String(req.body.buyer_email || '').trim().toLowerCase();
    let buyerId = null;
    if (buyerEmail) {
      const buyer = await pool.query(`SELECT id FROM users WHERE lower(email) = $1`, [buyerEmail]);
      if (buyer.rows.length === 0) {
        return res.status(404).json({ error: 'No account with that email' });
      }
      buyerId = buyer.rows[0].id;
    }

    await pool.query(`UPDATE listings SET status = 'sold', updated_at = NOW() WHERE id = $1`, [id]);
    if (buyerId) {
      await pool.query(
        `INSERT INTO orders (listing_id, seller_id, buyer_id, price, status, released_at, confirmed_at)
         VALUES ($1, $2, $3, $4, 'released', NOW(), NOW())`,
        [id, listing.seller_id, buyerId, listing.price]
      );
    }
    res.json({ status: 'sold' });
  } catch (err) {
    console.error('markSold failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function getMyPurchases(req, res) {
  try {
    const result = await pool.query(
      `SELECT o.id, o.listing_id, o.price, o.created_at, o.seller_id,
              l.title, l.category, l.location, l.listing_kind, l.price_unit,
              u.first_name AS seller_first_name, u.last_name AS seller_last_name
       FROM orders o
       JOIN listings l ON l.id = o.listing_id
       JOIN users u ON u.id = o.seller_id
       WHERE o.buyer_id = $1
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    res.json(await attachImages(result.rows.map((row) => ({ ...row, id: row.listing_id, order_id: row.id })), req));
  } catch (err) {
    console.error('getMyPurchases failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function recordView(req, res) {
  try {
    const { id } = req.params;
    const listing = await pool.query(`SELECT seller_id FROM listings WHERE id = $1`, [id]);
    if (listing.rows.length === 0) return res.status(404).json({ message: 'Listing not found' });
    if (req.user && sameUser(listing.rows[0].seller_id, req.user.id)) {
      return res.json({ counted: false });
    }
    const device = String(req.body.device_id || req.headers['x-device-id'] || '').slice(0, 80);
    const viewerKey = req.user ? `user:${req.user.id}` : device ? `device:${device}` : '';
    if (!viewerKey) return res.json({ counted: false });
    const inserted = await pool.query(
      `INSERT INTO listing_views (listing_id, viewer_key, viewed_on)
       VALUES ($1, $2, CURRENT_DATE)
       ON CONFLICT (listing_id, viewer_key, viewed_on) DO NOTHING
       RETURNING id`,
      [id, viewerKey]
    );
    if (inserted.rows.length) {
      await pool.query(`UPDATE listings SET view_count = view_count + 1 WHERE id = $1`, [id]);
    }
    res.json({ counted: inserted.rows.length > 0 });
  } catch (err) {
    console.error('recordView failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = {
  createListing,
  getListings,
  getListingById,
  getMyListings,
  deleteListing,
  updateListing,
  markSold,
  getMyPurchases,
  recordView,
};
