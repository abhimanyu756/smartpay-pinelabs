import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
});

// Products
export const getProducts = (category) =>
  api.get(`/products${category && category !== 'all' ? `?category=${category}` : ''}`).then(r => r.data);

export const getProduct = (id) =>
  api.get(`/products/${id}`).then(r => r.data);

// Cart
export const getCart = (userId = 1) =>
  api.get(`/cart/${userId}`).then(r => r.data);

export const addToCart = (productId, quantity = 1, userId = 1) =>
  api.post('/cart/add', { user_id: userId, product_id: productId, quantity }).then(r => r.data);

export const removeFromCart = (productId, userId = 1) =>
  api.delete(`/cart/${userId}/${productId}`).then(r => r.data);

export const clearCart = (userId = 1) =>
  api.delete(`/cart/${userId}`).then(r => r.data);

export const updateCartItem = (productId, quantity, userId = 1) =>
  api.put('/cart/update', { user_id: userId, product_id: productId, quantity }).then(r => r.data);

// SmartPay Agent
export const analyzePayment = (cartData) =>
  api.post('/agent/analyze', cartData).then(r => r.data);

// Payment
export const createPaymentOrder = (orderData) =>
  api.post('/payment/create-order', orderData).then(r => r.data);

export const getPaymentStatus = (orderId) =>
  api.get(`/payment/status/${orderId}`).then(r => r.data);

// Orders
export const getOrders = (userId = 1) =>
  api.get(`/orders/${userId}`).then(r => r.data);

export const getOrderDetail = (orderId) =>
  api.get(`/orders/detail/${orderId}`).then(r => r.data);

// Subscriptions
export const getSubscriptionPlans = () =>
  api.get('/subscriptions/plans').then(r => r.data);

export const createSubscription = (data) =>
  api.post('/subscriptions', data).then(r => r.data);

export const getSubscriptions = (userId = 1) =>
  api.get(`/subscriptions/${userId}`).then(r => r.data);

export const pauseSubscription = (id) =>
  api.put(`/subscriptions/${id}/pause`).then(r => r.data);

export const resumeSubscription = (id) =>
  api.put(`/subscriptions/${id}/resume`).then(r => r.data);

export const cancelSubscription = (id) =>
  api.put(`/subscriptions/${id}/cancel`).then(r => r.data);

export default api;
