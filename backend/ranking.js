/**
 * Recommended order for Home and Browse.
 *
 * score =
 *   recency (exponential decay, half-gone after about 3 days, max 40)
 *   + 15 if the listing has a photo
 *   + views, capped, at 0.25 each
 *   + 3 per save
 *   + 2 per message or offer
 *   + 10 if the seller is verified
 *   + 2 × seller rating
 *   + 12 if the listing is under 36 hours old
 *   − 18 if the listing is older than 21 days
 *
 * New listings get a light boost. Stale ones sink. Photos, saves, and
 * messages count more than raw views, so a quiet new listing with a picture
 * can still surface.
 */
function scoreListing(listing, now = Date.now()) {
  const created = new Date(listing.created_at).getTime();
  const ageHours = Number.isFinite(created) ? Math.max(0, (now - created) / 36e5) : 24 * 30;
  const recency = Math.exp(-ageHours / 72) * 40;
  const photos = listing.cover || (listing.images && listing.images.length) ? 15 : 0;
  const views = Math.min(Number(listing.view_count) || 0, 80) * 0.25;
  const saves = (Number(listing.save_count) || 0) * 3;
  const engagement = ((Number(listing.message_count) || 0) + (Number(listing.offer_count) || 0)) * 2;
  const verified = listing.seller_verified ? 10 : 0;
  const rating = (Number(listing.seller_rating) || 0) * 2;
  const fresh = ageHours < 36 ? 12 : 0;
  const stale = ageHours > 24 * 21 ? 18 : 0;
  return Math.round((recency + photos + views + saves + engagement + verified + rating + fresh - stale) * 10) / 10;
}

module.exports = { scoreListing };
