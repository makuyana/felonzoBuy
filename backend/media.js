const fs = require('fs');
const path = require('path');

function preferThumb(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('/uploads/')) return url;
  const thumb = url.replace(/(\.[a-zA-Z0-9]+)$/, '_thumb$1');
  const file = path.join(__dirname, 'uploads', path.basename(thumb));
  return fs.existsSync(file) ? thumb : url;
}

function absoluteUrl(req, url) {
  if (!url || typeof url !== 'string') return url || null;
  if (/^https?:\/\//i.test(url)) return url;
  const path = url.startsWith('/') ? url : `/${url}`;
  const host = req && typeof req.get === 'function' ? req.get('host') : '';
  if (!host) return path;
  const forwarded = req.headers && req.headers['x-forwarded-proto'];
  const proto = String(forwarded || req.protocol || 'http').split(',')[0].trim();
  return `${proto}://${host}${path}`;
}

function stampListings(listings, imageRows, req) {
  const grouped = new Map();
  for (const image of imageRows) {
    const key = String(image.listing_id);
    const list = grouped.get(key) || [];
    list.push({ ...image, url: absoluteUrl(req, image.url) });
    grouped.set(key, list);
  }
  return listings.map((listing) => {
    const images = grouped.get(String(listing.id)) || [];
    const cover = absoluteUrl(req, listing.cover || images[0]?.url || null);
    const ready = images.length ? images : cover ? [{ url: cover, position: 0 }] : [];
    return { ...listing, cover, images: ready };
  });
}

async function loadImages(pool, listings, req) {
  if (!listings.length) return listings;
  const ids = [...new Set(listings.map((listing) => Number(listing.id)).filter((id) => Number.isFinite(id)))];
  if (!ids.length) return stampListings(listings, [], req);
  const images = await pool.query(
    `SELECT id, listing_id, url, position
     FROM listing_images
     WHERE listing_id = ANY($1::int[])
     ORDER BY position ASC, id ASC`,
    [ids]
  );
  return stampListings(listings, images.rows, req);
}

module.exports = { absoluteUrl, loadImages, stampListings, preferThumb };
