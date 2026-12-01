const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();
const { register, login, getMe, updateMe } = require('./authController');
const verifyToken = require('./authMiddleware');
const { optionalAuth } = require('./authMiddleware');
const { createListing, getListings, getListingById, deleteListing, updateListing, getMyListings, markSold, getMyPurchases } = require('./listingController');
const { saveListing, unsaveListing, getSaved } = require('./savedController');
const { savePhoto, uploadDir } = require('./upload');
const {startConversation, sendMessage, getConversations, getConversationMessages} = require('./messagingController');
const cors = require('cors');

const {createReview,  getListingReviews, getSellerReviews} = require('./reviewsController');
const { getPublicProfile } = require('./usersController');


const app = express();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadDir));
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
app.get('/me/listings', verifyToken, getMyListings);
app.get('/me/purchases', verifyToken, getMyPurchases);
app.get('/me/saved', verifyToken, getSaved);

app.post('/uploads', verifyToken, savePhoto);
app.post('/saved', verifyToken, saveListing);
app.delete('/saved/:listingId', verifyToken, unsaveListing);

app.post('/listings', verifyToken, createListing);

app.get('/listings', getListings);

app.post('/listings/:id/sold', verifyToken, markSold);

app.get('/listings/:id', optionalAuth, getListingById);

app.delete('/listings/:id', verifyToken, deleteListing);

app.put('/listings/:id', verifyToken, updateListing);

app.post('/conversations', verifyToken, startConversation);

app.post('/messages', verifyToken, sendMessage);

app.get('/conversations', verifyToken, getConversations);

app.get('/conversations/:id/messages', verifyToken, getConversationMessages);

app.post('/reviews', verifyToken, createReview);

app.get('/listings/:id/reviews', getListingReviews);

app.get('/users/:id/reviews', getSellerReviews);
app.get('/users/:id', getPublicProfile);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});