const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// GET /api/user/preferences/:userId - Get AI payment preferences
router.get('/preferences/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Ensure preferences row exists
    let result = await pool.query('SELECT * FROM user_preferences WHERE user_id = $1', [userId]);
    if (result.rows.length === 0) {
      result = await pool.query(
        'INSERT INTO user_preferences (user_id) VALUES ($1) RETURNING *',
        [userId]
      );
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching user preferences:', err);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

// PUT /api/user/preferences/:userId - Update AI payment preferences
router.put('/preferences/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { ai_payment_enabled, ai_payment_threshold, preferred_card_id } = req.body;
    
    // Ensure user exists first
    const userExists = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);
    if (userExists.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if preferences row exists, insert if not
    const prefExists = await pool.query('SELECT id FROM user_preferences WHERE user_id = $1', [userId]);
    if (prefExists.rows.length === 0) {
      await pool.query('INSERT INTO user_preferences (user_id) VALUES ($1)', [userId]);
    }

    // Update fields
    const updates = [];
    const values = [];
    let paramIdx = 1;

    if (ai_payment_enabled !== undefined) {
      updates.push(`ai_payment_enabled = $${paramIdx++}`);
      values.push(ai_payment_enabled);
    }
    if (ai_payment_threshold !== undefined) {
      updates.push(`ai_payment_threshold = $${paramIdx++}`);
      values.push(ai_payment_threshold);
    }
    if (preferred_card_id !== undefined) {
      updates.push(`preferred_card_id = $${paramIdx++}`);
      values.push(preferred_card_id);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(userId);
    const query = `
      UPDATE user_preferences 
      SET ${updates.join(', ')} 
      WHERE user_id = $${paramIdx} 
      RETURNING *
    `;
    
    const result = await pool.query(query, values);
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating user preferences:', err);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

// GET /api/user/cards/:userId - Get user's saved payment methods
router.get('/cards/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      'SELECT * FROM payment_methods WHERE user_id = $1 AND is_active = true ORDER BY created_at DESC',
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching cards:', err);
    res.status(500).json({ error: 'Failed to fetch cards' });
  }
});

module.exports = router;
