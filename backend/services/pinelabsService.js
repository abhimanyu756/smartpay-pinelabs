const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const API_BASE = 'https://pluraluat.v2.pinepg.in';
const AUTH_URL = `${API_BASE}/api/auth/v1/token`;
const HOSTED_CHECKOUT_URL = `${API_BASE}/api/checkout/v1/orders`;
const ORDER_URL = `${API_BASE}/api/pay/v1/orders`;
const PLANS_URL = `${API_BASE}/api/v1/public/plans`;
const SUBSCRIPTIONS_URL = `${API_BASE}/api/v1/public/subscriptions`;
const CUSTOMERS_URL = `${API_BASE}/api/v1/public/customers`;

let cachedToken = null;
let tokenExpiry = null;

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    'accept': 'application/json',
    'Authorization': `Bearer ${token}`,
    'Request-Timestamp': new Date().toISOString(),
    'Request-ID': uuidv4()
  };
}

/**
 * Helper: wrap axios calls with detailed error logging
 */
async function apiCall(method, url, data, headers) {
  try {
    console.log(`[PineLabs API] ${method.toUpperCase()} ${url}`);
    const config = { method, url, headers };
    if (data) config.data = data;
    const response = await axios(config);
    console.log(`[PineLabs API] ${method.toUpperCase()} ${url} → ${response.status} OK`);
    return response;
  } catch (err) {
    const status = err.response?.status || 'NO_RESPONSE';
    const body = err.response?.data || err.message;
    console.error(`[PineLabs API] ${method.toUpperCase()} ${url} → ${status} FAILED:`, JSON.stringify(body));
    throw err;
  }
}

/**
 * Generate auth token from Pine Labs
 */
async function generateToken() {
  if (cachedToken && tokenExpiry && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  console.log('[PineLabs] Generating new auth token...');
  const response = await apiCall('post', AUTH_URL, {
    client_id: process.env.PINELABS_CLIENT_ID,
    client_secret: process.env.PINELABS_CLIENT_SECRET,
    grant_type: 'client_credentials'
  }, {
    'Content-Type': 'application/json',
    'accept': 'application/json',
    'Request-Timestamp': new Date().toISOString(),
    'Request-ID': uuidv4()
  });

  cachedToken = response.data.access_token;
  tokenExpiry = Date.now() + 50 * 60 * 1000;
  console.log('[PineLabs] Token generated successfully');

  return cachedToken;
}

/**
 * Create order via Pine Labs Hosted Checkout — returns redirect_url
 */
async function createOrder({ amount, customerEmail, customerName, customerPhone, merchantOrderRef, callbackUrl }) {
  const token = await generateToken();

  const payload = {
    merchant_order_reference: merchantOrderRef || `SMARTPAY_${Date.now()}`,
    order_amount: {
      value: Math.round(amount * 100),
      currency: 'INR'
    },
    purchase_details: {
      customer: {
        email_id: customerEmail || 'demo@smartpay.com',
        first_name: customerName?.split(' ')[0] || 'Demo',
        last_name: customerName?.split(' ')[1] || 'User',
        customer_id: `CUST_${Date.now()}`,
        mobile_number: customerPhone || '9999999999'
      }
    },
    callback_url: callbackUrl || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/payment/success`
  };

  const response = await apiCall('post', HOSTED_CHECKOUT_URL, payload, authHeaders(token));
  const data = response.data;

  return {
    order_id: data.order_id,
    checkout_url: data.redirect_url,
    order_token: data.token,
    status: 'CREATED'
  };
}

/**
 * Fetch order status
 */
async function getOrderStatus(orderId) {
  const token = await generateToken();
  const response = await apiCall('get', `${ORDER_URL}/${orderId}`, null, authHeaders(token));
  return response.data.data || response.data;
}

// ============================================
// SUBSCRIPTION / MANDATE APIs
// ============================================

/**
 * Create a customer on Pine Labs
 */
async function createCustomer({ email, name, phone }) {
  const token = await generateToken();

  const payload = {
    merchant_customer_reference: `SMARTPAY_CUST_${Date.now()}`,
    first_name: name?.split(' ')[0] || 'User',
    last_name: name?.split(' ').slice(1).join(' ') || 'SmartPay',
    email_id: email,
    mobile_number: phone,
    country_code: '91'
  };

  const response = await apiCall('post', CUSTOMERS_URL, payload, authHeaders(token));
  return response.data;
}

/**
 * Create a subscription plan on Pine Labs
 * frequency: "Week", "Month", "Day"
 */
async function createPlan({ planName, planDescription, frequency, amount, maxLimitAmount, endDate, initialDebitAmount }) {
  // Force a fresh token for subscription APIs
  cachedToken = null;
  tokenExpiry = null;
  const token = await generateToken();

  const payload = {
    plan_name: planName,
    plan_description: planDescription || planName,
    frequency: frequency,
    amount: {
      value: Math.round(amount * 100), // in paisa
      currency: 'INR'
    },
    max_limit_amount: {
      value: Math.round((maxLimitAmount || amount) * 100),
      currency: 'INR'
    },
    trial_period_in_days: 0,
    end_date: endDate,
    merchant_metadata: {
      key1: 'DD'
    },
    merchant_plan_reference: uuidv4(),
    auto_debit_ot: false
  };

  // Add initial debit amount for recurring (non-OT) plans
  if (initialDebitAmount) {
    payload.initial_debit_amount = {
      value: Math.round(initialDebitAmount * 100),
      currency: 'INR'
    };
  }

  const response = await apiCall('post', PLANS_URL, payload, authHeaders(token));
  return response.data;
}

/**
 * Create a subscription on Pine Labs
 */
async function createSubscription({ planId, customerId, startDate, endDate, callbackUrl, failureCallbackUrl }) {
  const token = await generateToken();

  const payload = {
    merchant_subscription_reference: uuidv4(),
    plan_id: planId,
    enable_notification: true,
    start_date: startDate || new Date().toISOString(),
    end_date: endDate,
    customer_id: customerId,
    allowed_payment_methods: ['UPI'],
    integration_mode: 'REDIRECT',
    merchant_metadata: {
      key1: 'DD',
      key2: 'XOF'
    },
    is_tpv_enabled: false,
    callback_url: callbackUrl,
    failure_callback_url: failureCallbackUrl || callbackUrl
  };

  const response = await apiCall('post', SUBSCRIPTIONS_URL, payload, authHeaders(token));
  return response.data;
}

/**
 * Create payment for a subscription (UPI mandate)
 */
async function createSubscriptionPayment({ orderId, amount }) {
  const token = await generateToken();

  const payload = {
    payments: [
      {
        payment_method: 'UPI',
        merchant_payment_reference: uuidv4(),
        payment_amount: {
          value: Math.round(amount * 100),
          currency: 'INR'
        },
        payment_option: {
          upi_details: {
            txn_mode: 'INTENT'
          }
        },
        mandate_info: {
          request_type: 'CREATE_MANDATE'
        }
      }
    ]
  };

  const response = await apiCall('post', `${ORDER_URL}/${orderId}/payments`, payload, authHeaders(token));
  return response.data;
}

/**
 * Get subscription status
 */
async function getSubscriptionStatus(subscriptionId) {
  const token = await generateToken();
  const response = await apiCall('get', `${SUBSCRIPTIONS_URL}/${subscriptionId}`, null, authHeaders(token));
  return response.data;
}

module.exports = {
  generateToken,
  createOrder,
  getOrderStatus,
  createCustomer,
  createPlan,
  createSubscription,
  createSubscriptionPayment,
  getSubscriptionStatus
};
