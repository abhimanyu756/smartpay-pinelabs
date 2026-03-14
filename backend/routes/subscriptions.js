const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const pinelabs = require('../services/pinelabsService');

// Map our plans to Pine Labs frequency
const FREQUENCY_MAP = {
  weekly: 'Week',
  monthly: 'Month',
  '3month': 'Month',
  '6month': 'Month',
  yearly: 'Year'
};

// Plan durations and discount percentages
const PLAN_DISCOUNTS = {
  weekly: 0,
  monthly: 5,
  '3month': 8,
  '6month': 12,
  yearly: 15
};

// Calculate end date based on plan
function getEndDate(plan) {
  const end = new Date();
  switch (plan) {
    case 'weekly': end.setDate(end.getDate() + 7); break;
    case 'monthly': end.setMonth(end.getMonth() + 1); break;
    case '3month': end.setMonth(end.getMonth() + 3); break;
    case '6month': end.setMonth(end.getMonth() + 6); break;
    case 'yearly': end.setFullYear(end.getFullYear() + 1); break;
    default: end.setMonth(end.getMonth() + 1);
  }
  return end.toISOString();
}

const PLAN_LABELS = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  '3month': '3 Months',
  '6month': '6 Months',
  yearly: 'Yearly'
};

const DELIVERY_LABELS = {
  daily: 'Every Day',
  alternate_days: 'Alternate Days',
  weekly: 'Once a Week',
  same_daily: 'Same Item Daily'
};

// GET /api/subscriptions/plans — get available subscription plans
router.get('/plans', (req, res) => {
  res.json({
    plans: Object.entries(PLAN_LABELS).map(([key, label]) => ({
      key,
      label,
      discount: PLAN_DISCOUNTS[key]
    })),
    delivery_patterns: Object.entries(DELIVERY_LABELS).map(([key, label]) => ({
      key,
      label
    }))
  });
});

// POST /api/subscriptions — create subscription with Pine Labs payment
router.post('/', async (req, res) => {
  try {
    const {
      user_id = 1,
      product_id,
      plan,
      delivery_pattern,
      quantity = 1
    } = req.body;

    if (!product_id || !plan || !delivery_pattern) {
      return res.status(400).json({ error: 'product_id, plan, and delivery_pattern are required' });
    }

    // Get product
    const productResult = await pool.query('SELECT * FROM products WHERE id = $1', [product_id]);
    if (productResult.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = productResult.rows[0];
    const discount = PLAN_DISCOUNTS[plan] || 0;
    const pricePerDelivery = parseFloat(product.price) * quantity * (1 - discount / 100);
    const endDate = getEndDate(plan);

    // Get user info
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [user_id]);
    const user = userResult.rows[0];

    let pineLabsOrderId = null;
    let redirectUrl = null;

    try {
      // Use hosted checkout for subscription payment (Plan/Subscription APIs require merchant enablement)
      const callbackUrl = `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/subscriptions/callback`;

      console.log('[Subscription] Creating hosted checkout order for subscription payment...');
      const orderResponse = await pinelabs.createOrder({
        amount: pricePerDelivery,
        customerEmail: user?.email || 'demo@smartpay.com',
        customerName: user?.name || 'Demo User',
        customerPhone: user?.phone || '9999999999',
        merchantOrderRef: `SUB_${product_id}_${plan}_${Date.now()}`,
        callbackUrl
      });

      pineLabsOrderId = orderResponse.order_id;
      redirectUrl = orderResponse.checkout_url;
      console.log('[Subscription] Order created:', pineLabsOrderId, 'Redirect:', redirectUrl);
    } catch (plErr) {
      console.error('[Subscription] Pine Labs payment error:', plErr.response?.data || plErr.message);
      // Continue saving locally even if Pine Labs fails
    }

    // Save subscription in our DB
    const nextDelivery = new Date();
    nextDelivery.setDate(nextDelivery.getDate() + 1);

    const result = await pool.query(
      `INSERT INTO subscriptions (user_id, product_id, plan, delivery_pattern, quantity, price_per_delivery,
       pine_labs_order_id, end_date, next_delivery, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [user_id, product_id, plan, delivery_pattern, quantity, pricePerDelivery,
       pineLabsOrderId, endDate, nextDelivery,
       pineLabsOrderId ? 'pending' : 'active']
    );

    res.json({
      subscription: result.rows[0],
      product,
      discount_applied: `${discount}%`,
      plan_label: PLAN_LABELS[plan],
      delivery_label: DELIVERY_LABELS[delivery_pattern],
      redirect_url: redirectUrl,
      pine_labs: {
        order_id: pineLabsOrderId
      }
    });
  } catch (err) {
    console.error('Error creating subscription:', err);
    res.status(500).json({ error: 'Failed to create subscription', details: err.message });
  }
});

// GET/POST /api/subscriptions/callback — Pine Labs subscription callback
async function handleSubscriptionCallback(req, res) {
  try {
    const data = { ...req.query, ...req.body };
    console.log('Subscription callback:', JSON.stringify(data));

    const { order_id, status } = data;
    const normalizedStatus = (status || '').toLowerCase();
    const isSuccess = ['authorized', 'processed', 'success', 'active'].includes(normalizedStatus);

    if (order_id) {
      await pool.query(
        `UPDATE subscriptions SET status = $1, updated_at = NOW() WHERE pine_labs_order_id = $2`,
        [isSuccess ? 'active' : 'failed', order_id]
      );
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const params = new URLSearchParams();
    params.set('status', isSuccess ? 'success' : 'failed');
    if (order_id) params.set('order_id', order_id);
    params.set('type', 'subscription');

    res.redirect(`${frontendUrl}/payment/success?${params.toString()}`);
  } catch (err) {
    console.error('Subscription callback error:', err);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/payment/success?status=failed&type=subscription`);
  }
}
router.get('/callback', handleSubscriptionCallback);
router.post('/callback', handleSubscriptionCallback);

// GET /api/subscriptions/:userId — get all subscriptions for a user
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT s.*, p.name as product_name, p.image_url, p.category, p.merchant_name, p.price as original_price
       FROM subscriptions s
       JOIN products p ON p.id = s.product_id
       WHERE s.user_id = $1
       ORDER BY s.created_at DESC`,
      [userId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching subscriptions:', err);
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
});

// PUT /api/subscriptions/:id/pause
router.put('/:id/pause', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE subscriptions SET status = 'paused', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to pause subscription' });
  }
});

// PUT /api/subscriptions/:id/resume
router.put('/:id/resume', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE subscriptions SET status = 'active', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to resume subscription' });
  }
});

// PUT /api/subscriptions/:id/cancel
router.put('/:id/cancel', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE subscriptions SET status = 'cancelled', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

module.exports = router;
