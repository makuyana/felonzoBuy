const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});


// function start a conversation between seller and buyer

async function startConversation(req, res) {
  try {
    const { listing_id } = req.body;
    const buyer_id = req.user.id;

    if (!listing_id) {
      return res.status(400).json({ error: 'listing_id is required' });
    }

    // find the listing so we know who the seller is
    const listingResult = await pool.query(`SELECT * FROM listings WHERE id = $1`, [listing_id]);

    if (listingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const seller_id = listingResult.rows[0].seller_id;

    if (seller_id === buyer_id) {
      return res.status(400).json({ error: 'You cannot start a conversation on your own listing' });
    }


    // check if a conversation already exists between this buyer and seller for this listing
    const existing = await pool.query(
      `SELECT * FROM conversations WHERE listing_id = $1 AND buyer_id = $2 AND seller_id = $3`,
      [listing_id, buyer_id, seller_id]
    );

    if (existing.rows.length > 0) {
      return res.status(200).json(existing.rows[0]);
    }

    const result = await pool.query(
      `INSERT INTO conversations (listing_id, buyer_id, seller_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [listing_id, buyer_id, seller_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error in startConversation:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

//function allows buyer and seller to message each other

async function  sendMessage(req, res) {
    try{
        const { conversation_id, content } = req.body;
        const sender_id  = req.user.id;

        if (!conversation_id || !content) {
            return res.status(400).json({ error: 'conversation_id and content are required' });
        }

        const conversationResult = await pool.query(`SELECT * FROM conversations WHERE id = $1`, [conversation_id]);

        if (conversationResult.rows.length === 0) {
            return res.status(404).json({message: "conversation not found"})
        }


        const conversation = conversationResult.rows[0];

        if (conversation.buyer_id !== req.user.id && conversation.seller_id !== req.user.id) {
            return res.status(403).json({ error: 'You are not part of this conversation' });
        }


        const result = await pool.query(
            `INSERT INTO messages (conversation_id, sender_id, content)
            VALUES ($1, $2, $3)
            RETURNING *`,
            [conversation_id, sender_id, content]
        );

        res.status(201).json(result.rows[0]);

    } catch (error) {
        console.error('Error in sendMessage:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}


async function getConversations(req, res) {
    try {
        const user_id = req.user.id;

        const result = await pool.query(
            `SELECT 
                c.id,
                c.listing_id,
                c.buyer_id,
                c.seller_id,
                c.created_at,
                l.title AS listing_title,
                CASE 
                    WHEN c.buyer_id = $1 THEN seller.first_name || ' ' || seller.last_name
                    ELSE buyer.first_name || ' ' || buyer.last_name
                END AS other_user_name,
                CASE WHEN c.buyer_id = $1 THEN c.seller_id ELSE c.buyer_id END AS other_user_id,
                CASE WHEN c.buyer_id = $1 THEN seller.avatar_url ELSE buyer.avatar_url END AS other_avatar_url,
                l.price AS listing_price,
                l.price_unit AS listing_price_unit,
                (
                    SELECT url FROM listing_images
                    WHERE listing_id = l.id
                    ORDER BY position ASC, id ASC
                    LIMIT 1
                ) AS listing_image,
                (
                    SELECT content FROM messages 
                    WHERE conversation_id = c.id 
                    ORDER BY created_at DESC LIMIT 1
                ) AS last_message,
                (
                    SELECT created_at FROM messages 
                    WHERE conversation_id = c.id 
                    ORDER BY created_at DESC LIMIT 1
                ) AS last_message_at
            FROM conversations c
            JOIN listings l ON l.id = c.listing_id
            JOIN users buyer ON buyer.id = c.buyer_id
            JOIN users seller ON seller.id = c.seller_id
            WHERE c.buyer_id = $1 OR c.seller_id = $1
            ORDER BY last_message_at DESC NULLS LAST`,
            [user_id]
        );

        res.json(result.rows);

     } catch (error) {
        console.error('Error in getConversations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
 }


async function getConversationMessages(req, res) {
    try{
        const {id} = req.params;
        const user_id = req.user.id;

        const result = await pool.query(`SELECT * FROM conversations WHERE id = $1`, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({message: "conversation not found"})
        }

        const conversation = result.rows[0];

        if (conversation.buyer_id !== req.user.id && conversation.seller_id !== req.user.id){
            return res.status(403).json({ error: 'You are not part of this conversation' });
        }

        const messagesResult = await pool.query(
             `SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC`,
            [id]
        );

        const otherId = Number(conversation.buyer_id) === Number(user_id)
          ? conversation.seller_id
          : conversation.buyer_id;
        const other = await pool.query(
          `SELECT id, first_name, last_name, avatar_url FROM users WHERE id = $1`,
          [otherId]
        );
        const listing = await pool.query(
          `SELECT l.id, l.title, l.price, l.price_unit,
                  (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY position ASC, id ASC LIMIT 1) AS image
           FROM listings l WHERE l.id = $1`,
          [conversation.listing_id]
        );

        res.status(200).json({
          messages: messagesResult.rows,
          other_user: other.rows[0] || null,
          listing: listing.rows[0] || null,
        });

     } catch (error) {
        console.error('Error in getConversationMEssages:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
 

module.exports = { startConversation, sendMessage, getConversations, getConversationMessages };