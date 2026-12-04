require('dotenv').config();

const secret = process.env.JWT_SECRET || '';
if (
  process.env.NODE_ENV === 'production' &&
  (secret.length < 24 || secret === 'replace-with-a-long-random-string')
) {
  console.error('JWT_SECRET is required in production');
  process.exit(1);
}

const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pool = require('./db');
const { register, login, getMe, updateMe } = require('./authController');
const verifyToken = require('./authMiddleware');
const { optionalAuth } = require('./authMiddleware');
const { createListing, getListings, getListingById, deleteListing, updateListing, getMyListings, markSold, getMyPurchases, recordView } = require('./listingController');
const { saveListing, unsaveListing, getSaved } = require('./savedController');
const { savePhoto, uploadDir } = require('./upload');
const {startConversation, sendMessage, getConversations, getConversationMessages} = require('./messagingController');
const cors = require('cors');

const {createReview,  getListingReviews, getSellerReviews} = require('./reviewsController');
const { getPublicProfile } = require('./usersController');
const { changePassword, deleteAccount, summary, listAddresses, addAddress, deleteAddress } = require('./accountController');
const { startPhone, confirmPhone, submitIdentity, submitBank } = require('./verificationController');
const { savePrivate, readPrivate } = require('./privateFiles');
const { listNotifications, markNotificationsRead } = require('./notificationsController');
const { createOffer, acceptOffer, declineOffer, counterOffer, listOffers } = require('./offersController');
const { createOrder, listOrders, getOrder, payOrder, shipOrder, deliverOrder, confirmOrder, disputeOrder, cancelOrder } = require('./ordersController');
const { blockUser, unblockUser, listBlocks, reportUser } = require('./safetyController');


const app = express();
app.set('trust proxy', 1);

const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const writeLimit = rateLimit({ windowMs: 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false });

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(compression());
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: '1mb' }));
app.use('/login', authLimit);
app.use('/register', authLimit);
app.use('/messages', writeLimit);
app.use('/uploads', express.static(uploadDir, {
  maxAge: '7d',
  setHeaders(res) {
    res.setHeader('Cache-Control', 'public, max-age=604800');
  },
}));
const PORT = process.env.PORT || 3000;

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('health check failed:', err.code || 'error');
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.post('/register', register);

app.post('/login', login);


app.get('/me', verifyToken, getMe);
app.patch('/me', verifyToken, updateMe);
app.post('/me/password', verifyToken, changePassword);
app.post('/me/delete', verifyToken, deleteAccount);
app.get('/me/summary', verifyToken, summary);
app.get('/me/addresses', verifyToken, listAddresses);
app.post('/me/addresses', verifyToken, addAddress);
app.delete('/me/addresses/:id', verifyToken, deleteAddress);
app.get('/notifications', verifyToken, listNotifications);
app.post('/notifications/read', verifyToken, markNotificationsRead);
app.post('/verification/phone/start', verifyToken, startPhone);
app.post('/verification/phone/confirm', verifyToken, confirmPhone);
app.post('/verification/files', verifyToken, savePrivate);
app.get('/verification/files/:name', verifyToken, readPrivate);
app.post('/verification/identity', verifyToken, submitIdentity);
app.post('/verification/bank', verifyToken, submitBank);
app.post('/blocks', verifyToken, blockUser);
app.get('/blocks', verifyToken, listBlocks);
app.delete('/blocks/:userId', verifyToken, unblockUser);
app.post('/reports', verifyToken, reportUser);
app.get('/me/listings', verifyToken, getMyListings);
app.get('/me/purchases', verifyToken, getMyPurchases);
app.get('/me/saved', verifyToken, getSaved);

app.post('/uploads', writeLimit, verifyToken, savePhoto);
app.post('/saved', verifyToken, saveListing);
app.delete('/saved/:listingId', verifyToken, unsaveListing);

app.post('/listings', verifyToken, createListing);

app.get('/listings', getListings);

app.post('/listings/:id/sold', verifyToken, markSold);
app.post('/listings/:id/view', optionalAuth, recordView);

app.get('/listings/:id', optionalAuth, getListingById);

app.delete('/listings/:id', verifyToken, deleteListing);

app.put('/listings/:id', verifyToken, updateListing);

app.post('/conversations', verifyToken, startConversation);

app.post('/messages', verifyToken, sendMessage);

app.get('/conversations', verifyToken, getConversations);

app.get('/conversations/:id/messages', verifyToken, getConversationMessages);

app.post('/offers', verifyToken, createOffer);
app.get('/offers', verifyToken, listOffers);
app.post('/offers/:id/accept', verifyToken, acceptOffer);
app.post('/offers/:id/decline', verifyToken, declineOffer);
app.post('/offers/:id/counter', verifyToken, counterOffer);

app.post('/orders', verifyToken, createOrder);
app.get('/orders', verifyToken, listOrders);
app.get('/orders/:id', verifyToken, getOrder);
app.post('/orders/:id/pay', verifyToken, payOrder);
app.post('/orders/:id/ship', verifyToken, shipOrder);
app.post('/orders/:id/deliver', verifyToken, deliverOrder);
app.post('/orders/:id/confirm', verifyToken, confirmOrder);
app.post('/orders/:id/dispute', verifyToken, disputeOrder);
app.post('/orders/:id/cancel', verifyToken, cancelOrder);

app.post('/reviews', verifyToken, createReview);

app.get('/listings/:id/reviews', getListingReviews);

app.get('/users/:id/reviews', getSellerReviews);
app.get('/users/:id', getPublicProfile);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});