const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const pinelabs = require('../services/pinelabsService');

// Pine Labs status mapping based on their webhook docs
// PROCESSED/CHARGED/CAPTURED/AUTHORIZED → success
// CANCELLED → cancelled
// FAILED/ATTEMPTED → failed
const SUCCESS_STATUSES = ['processed', 'charged', 'captured', 'authorized', 'success'];
const CANCELLED_STATUSES = ['cancelled', 'canceled'];
const FAILED_STATUSES = ['failed', 'attempted'];

function normalizePineLabsStatus(rawStatus) {
  const s = (rawStatus || '').toLowerCase();
  if (SUCCESS_STATUSES.includes(s)) return 'success';
  if (CANCELLED_STATUSES.includes(s)) return 'cancelled';
  return 'failed';
}

// POST /api/payment/create-order — create Pine Labs order
router.post('/create-order', async (req, res) => {
  try {
    const {
      user_id = 1,
      amount,
      savings = 0,
      payment_method_id,
      payment_method_name,
      items = [],
      customer_email,
      customer_name,
      customer_phone
    } = req.body;

    if (!amount) {
      return res.status(400).json({ error: 'Amount is required' });
    }

    const merchantOrderRef = `SMARTPAY_${Date.now()}`;

    // Create order via Pine Labs
    const orderResponse = await pinelabs.createOrder({
      amount,
      customerEmail: customer_email,
      customerName: customer_name,
      customerPhone: customer_phone,
      merchantOrderRef,
      callbackUrl: `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/payment/redirect`
    });

    // Save order in orders table
    await pool.query(
      `INSERT INTO orders (user_id, order_id, pine_labs_order_id, total_amount, savings, payment_method, payment_method_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'created')`,
      [user_id, merchantOrderRef, orderResponse.order_id, amount, savings, payment_method_name, payment_method_id]
    );

    // Save order line items from cart
    if (items.length > 0) {
      for (const item of items) {
        await pool.query(
          `INSERT INTO order_items (order_id, product_id, product_name, product_price, quantity, subtotal)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [merchantOrderRef, item.id, item.name, item.price, item.quantity, item.subtotal || (item.price * item.quantity)]
        );
      }
    }

    // Save transaction in DB (for backwards compat)
    await pool.query(
      `INSERT INTO transactions (user_id, order_id, pine_labs_order_id, amount, savings, payment_method_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'created')`,
      [user_id, merchantOrderRef, orderResponse.order_id, amount, savings, payment_method_id]
    );

    res.json({
      order_id: merchantOrderRef,
      pine_labs_order_id: orderResponse.order_id,
      payment_url: orderResponse.checkout_url,
      order_token: orderResponse.order_token,
      allowed_payment_methods: orderResponse.allowed_payment_methods,
      status: 'created'
    });
  } catch (err) {
    console.error('Payment order creation error:', err.response?.data || err.message);
    res.status(500).json({
      error: 'Failed to create payment order',
      details: err.response?.data || err.message
    });
  }
});

// GET/POST /api/payment/redirect — Pine Labs redirects browser here after payment
async function handlePaymentRedirect(req, res) {
  try {
    // Pine Labs sends data as POST with application/x-www-form-urlencoded
    const data = { ...req.query, ...req.body };
    console.log('Pine Labs redirect:', JSON.stringify(data));

    const { order_id, status } = data;
    const normalizedStatus = normalizePineLabsStatus(status);

    // Update transaction and order status in DB
    if (order_id) {
      const dbStatus = normalizedStatus === 'success' ? 'completed' : normalizedStatus;
      await pool.query(
        `UPDATE transactions SET status = $1 WHERE pine_labs_order_id = $2 OR order_id = $2`,
        [dbStatus, order_id]
      );
      await pool.query(
        `UPDATE orders SET status = $1, updated_at = NOW() WHERE pine_labs_order_id = $2 OR order_id = $2`,
        [dbStatus, order_id]
      );
    }

    // Redirect to frontend with normalized status
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const params = new URLSearchParams();
    params.set('status', normalizedStatus);
    if (order_id) params.set('order_id', order_id);

    const redirectUrl = `${frontendUrl}/payment/success?${params.toString()}`;
    console.log('Redirecting to:', redirectUrl);
    res.redirect(redirectUrl);
  } catch (err) {
    console.error('Payment redirect error:', err);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/payment/success?status=failed`);
  }
}
router.get('/redirect', handlePaymentRedirect);
router.post('/redirect', handlePaymentRedirect);

// POST /api/payment/webhook — Pine Labs webhook events (ORDER_PROCESSED, PAYMENT_FAILED, etc.)
router.post('/webhook', async (req, res) => {
  try {
    const { event_type, data } = req.body;
    console.log('Pine Labs webhook:', event_type, JSON.stringify(data));

    if (!data) {
      return res.json({ received: true });
    }

    const orderId = data.order_id;
    if (!orderId) {
      return res.json({ received: true });
    }

    let dbStatus;
    switch (event_type) {
      case 'ORDER_PROCESSED':
        dbStatus = 'completed';
        break;
      case 'ORDER_AUTHORIZED':
        dbStatus = 'authorized';
        break;
      case 'ORDER_CANCELLED':
        dbStatus = 'cancelled';
        break;
      case 'ORDER_FAILED':
      case 'PAYMENT_FAILED':
        dbStatus = 'failed';
        break;
      case 'REFUND_PROCESSED':
        dbStatus = 'refunded';
        break;
      case 'REFUND_FAILED':
        dbStatus = 'refund_failed';
        break;
      default:
        dbStatus = null;
    }

    if (dbStatus) {
      await pool.query(
        `UPDATE transactions SET status = $1 WHERE pine_labs_order_id = $2 OR order_id = $2`,
        [dbStatus, orderId]
      );
    }

    res.json({ received: true, event_type, status: dbStatus });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// POST /api/payment/callback — legacy callback (keep for backwards compatibility)
router.post('/callback', async (req, res) => {
  try {
    console.log('Payment callback received:', JSON.stringify(req.body));
    const { order_id, status } = req.body;

    if (order_id) {
      const dbStatus = normalizePineLabsStatus(status) === 'success' ? 'completed' : normalizePineLabsStatus(status);
      await pool.query(
        `UPDATE transactions SET status = $1 WHERE pine_labs_order_id = $2 OR order_id = $2`,
        [dbStatus, order_id]
      );
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Callback error:', err);
    res.status(500).json({ error: 'Callback processing failed' });
  }
});

// GET /api/payment/status/:orderId — check order status
router.get('/status/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    // Check local DB first
    const dbResult = await pool.query(
      'SELECT * FROM transactions WHERE order_id = $1 OR pine_labs_order_id = $1',
      [orderId]
    );

    // Try Pine Labs API for live status
    let pinelabsStatus = null;
    try {
      pinelabsStatus = await pinelabs.getOrderStatus(orderId);
    } catch (e) {
      // Pine Labs status check failed, use DB status
    }

    // Normalize the status for frontend
    const rawStatus = pinelabsStatus?.status || dbResult.rows[0]?.status;
    const normalizedStatus = rawStatus ? normalizePineLabsStatus(rawStatus) : null;

    res.json({
      transaction: dbResult.rows[0] || null,
      pine_labs_status: pinelabsStatus,
      normalized_status: normalizedStatus
    });
  } catch (err) {
    console.error('Status check error:', err);
    res.status(500).json({ error: 'Status check failed' });
  }
});

// GET /api/payment/savings/:userId — total savings for user
router.get('/savings/:userId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        COUNT(*) as total_transactions,
        COALESCE(SUM(savings), 0) as total_savings,
        COALESCE(SUM(amount), 0) as total_spent
      FROM transactions
      WHERE user_id = $1 AND status = 'completed'`,
      [req.params.userId]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch savings' });
  }
});

module.exports = router;
