const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// POST /api/cart/add — add product to cart (DB-backed)
router.post('/add', async (req, res) => {
  try {
    const { user_id = 1, product_id, quantity = 1 } = req.body;

    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + $3, updated_at = NOW()`,
      [user_id, product_id, quantity]
    );

    res.json({ message: 'Added to cart' });
  } catch (err) {
    console.error('Error adding to cart:', err);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
});

// GET /api/cart/:userId — get cart with product details
router.get('/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;

    const result = await pool.query(
      `SELECT p.*, ci.quantity, (p.price * ci.quantity) as subtotal
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1
       ORDER BY ci.created_at DESC`,
      [userId]
    );

    const items = result.rows;
    const total = items.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);
    const count = items.reduce((sum, item) => sum + item.quantity, 0);

    res.json({ items, total, count });
  } catch (err) {
    console.error('Error fetching cart:', err);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// DELETE /api/cart/:userId/:productId — remove item
router.delete('/:userId/:productId', async (req, res) => {
  try {
    const { userId, productId } = req.params;
    await pool.query(
      'DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2',
      [userId, productId]
    );
    res.json({ message: 'Removed from cart' });
  } catch (err) {
    console.error('Error removing from cart:', err);
    res.status(500).json({ error: 'Failed to remove from cart' });
  }
});

// DELETE /api/cart/:userId — clear cart
router.delete('/:userId', async (req, res) => {
  try {
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [req.params.userId]);
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    console.error('Error clearing cart:', err);
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

// PUT /api/cart/update — update quantity
router.put('/update', async (req, res) => {
  try {
    const { user_id = 1, product_id, quantity } = req.body;

    if (quantity <= 0) {
      await pool.query(
        'DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2',
        [user_id, product_id]
      );
    } else {
      await pool.query(
        `UPDATE cart_items SET quantity = $1, updated_at = NOW()
         WHERE user_id = $2 AND product_id = $3`,
        [quantity, user_id, product_id]
      );
    }

    res.json({ message: 'Cart updated' });
  } catch (err) {
    console.error('Error updating cart:', err);
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

module.exports = router;
