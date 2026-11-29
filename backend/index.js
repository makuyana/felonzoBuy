const express = require('express');
const { register, login } = require('./authController');
const verifyToken = require('./authMiddleware');
const { createListing, getListings, getListingById, deleteListing, updateListing } = require('./listingController');
const {startConversation, sendMessage, getConversations, getConversationMessages} = require('./messagingController');
const cors = require('cors');

const {createReview,  getListingReviews, getSellerReviews} = require('./reviewsController');


const app = express();

app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3000;

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/register', register);

app.post('/login', login);


app.get('/me', verifyToken, (req, res) => {
  res.json({ message: 'You are authenticated', user: req.user });
});

app.post('/listings', verifyToken, createListing);

app.get('/listings', getListings);

app.get('/listings/:id', getListingById);

app.delete('/listings/:id', verifyToken, deleteListing);

app.put('/listings/:id', verifyToken, updateListing);

app.post('/conversations', verifyToken, startConversation);

app.post('/messages', verifyToken, sendMessage);

app.get('/conversations', verifyToken, getConversations);

app.get('/conversations/:id/messages', verifyToken, getConversationMessages);

app.post('/reviews', verifyToken, createReview);

app.get('/listings/:id/reviews', getListingReviews);

app.get('/users/:id/reviews', getSellerReviews);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});