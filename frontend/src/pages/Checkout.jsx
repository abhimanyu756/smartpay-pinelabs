import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShoppingBag, ArrowLeft, Loader2, XCircle, Repeat } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { createPaymentOrder, createSubscription } from '../services/api';
import SmartPayPanel from '../components/SmartPayPanel';

// Helper to get subscription config for a product
function getSubConfig(productId) {
  try {
    const raw = localStorage.getItem(`smartpay_sub_config_${productId}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export default function Checkout() {
  const { cartItems, cartTotal, cartCount, fetchCart, clearCartItems } = useCart();
  const { user, isLoggedIn } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [lastRecommendation, setLastRecommendation] = useState(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isAutoPay = searchParams.get('auto') === '1';

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    fetchCart();
  }, [fetchCart, isLoggedIn, navigate]);

  // Find subscription items in cart
  const subscriptionItems = cartItems.filter(item => getSubConfig(item.id));
  const regularItems = cartItems.filter(item => !getSubConfig(item.id));
  const hasSubscriptions = subscriptionItems.length > 0;

  // Handle mandate creation for subscription items
  const handleSubscriptionPay = async () => {
    setProcessing(true);
    setPaymentError(null);

    try {
      // Process each subscription item
      for (const item of subscriptionItems) {
        const subConfig = getSubConfig(item.id);
        if (!subConfig) continue;

        const response = await createSubscription({
          user_id: user?.id || 1,
          product_id: item.id,
          plan: subConfig.plan,
          delivery_pattern: subConfig.delivery_pattern,
          quantity: subConfig.quantity || item.quantity
        });

        // If Pine Labs returns a redirect URL for UPI mandate
        if (response.redirect_url) {
          // Store subscription info for callback
          sessionStorage.setItem('smartpay_subscription', JSON.stringify({
            subscriptionId: response.subscription?.id,
            productName: item.name,
            plan: subConfig.plan_label,
            pricePerDelivery: subConfig.price_per_delivery
          }));

          // Clean up subscription configs from localStorage
          subscriptionItems.forEach(si => localStorage.removeItem(`smartpay_sub_config_${si.id}`));

          window.location.href = response.redirect_url;
          return;
        }
      }

      // No redirect URL — subscription created locally (Pine Labs might have failed silently)
      // Clean up subscription configs
      subscriptionItems.forEach(si => localStorage.removeItem(`smartpay_sub_config_${si.id}`));

      // Navigate to success
      navigate('/payment/success?status=success&type=subscription');
    } catch (err) {
      console.error('Subscription mandate failed:', err);
      setProcessing(false);
      setPaymentError(err.response?.data?.error || err.response?.data?.details || 'Failed to set up auto-pay mandate. Please try again.');
    }
  };

  // Handle regular payment (existing flow)
  const handlePaymentSelect = async (selectedOption) => {
    setProcessing(true);
    setPaymentError(null);
    setLastRecommendation(selectedOption);

    try {
      const response = await createPaymentOrder({
        user_id: user?.id || 1,
        amount: cartTotal,
        savings: selectedOption.savings.total_savings || 0,
        payment_method_id: selectedOption.payment_method.id,
        payment_method_name: `${selectedOption.payment_method.provider} ${selectedOption.payment_method.card_name}`,
        items: cartItems.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity, subtotal: i.subtotal })),
        customer_email: user?.email || 'demo@smartpay.com',
        customer_name: user?.name || 'Demo User',
        customer_phone: user?.phone || '9999999999'
      });

      sessionStorage.setItem('smartpay_payment', JSON.stringify({
        orderId: response.order_id,
        pineLabsOrderId: response.pine_labs_order_id,
        amount: cartTotal,
        savings: selectedOption.savings.total_savings,
        paymentMethod: `${selectedOption.payment_method.provider} ${selectedOption.payment_method.card_name}`,
        breakdown: selectedOption.savings
      }));

      if (response.payment_url) {
        window.location.href = response.payment_url;
        return;
      }

      setProcessing(false);
      setPaymentError('Payment gateway did not return a checkout URL. Please try again.');
    } catch (err) {
      console.error('Payment failed:', err);
      setProcessing(false);
      setPaymentError(err.response?.data?.details || 'Failed to connect to payment gateway. Please try again.');
    }
  };

  if (cartCount === 0) {
    return (
      <div className="text-center py-20">
        <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">No items to checkout</h2>
        <button
          onClick={() => navigate('/')}
          className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 cursor-pointer"
        >
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <button
        onClick={() => navigate('/cart')}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Cart
      </button>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Order Summary — Left */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 p-5 sticky top-24">
            <h2 className="font-bold text-gray-900 mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4">
              {cartItems.map(item => {
                const subConfig = getSubConfig(item.id);
                return (
                  <div key={item.id} className="flex items-center gap-3">
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded-lg"
                      onError={(e) => {
                        e.target.src = `https://placehold.co/48x48/e2e8f0/64748b?text=${encodeURIComponent(item.name.charAt(0))}`;
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                      <p className="text-xs text-gray-400">{item.merchant_name} &middot; Qty: {item.quantity}</p>
                      {subConfig && (
                        <p className="text-xs text-purple-600 font-medium flex items-center gap-1 mt-0.5">
                          <Repeat className="w-3 h-3" />
                          {subConfig.plan_label} &middot; {subConfig.delivery_label}
                          {subConfig.discount > 0 && ` · ${subConfig.discount}% off`}
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                      {Number(item.subtotal).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="border-t pt-3">
              <div className="flex justify-between">
                <span className="font-medium text-gray-600">Total</span>
                <span className="text-xl font-bold text-gray-900">
                  {cartTotal.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Section — Right */}
        <div className="lg:col-span-3">
          {processing ? (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
              <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {hasSubscriptions ? 'Setting up Auto-Pay Mandate...' : 'Processing Payment...'}
              </h3>
              <p className="text-gray-500">
                {hasSubscriptions ? 'Creating UPI mandate via Pine Labs' : 'Redirecting to Pine Labs payment gateway'}
              </p>
            </div>
          ) : (
            <>
              {paymentError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-red-800">
                      {hasSubscriptions ? 'Mandate Setup Failed' : 'Payment Failed'}
                    </p>
                    <p className="text-sm text-red-600 mt-1">{paymentError}</p>
                  </div>
                </div>
              )}

              {/* Subscription Mandate Section */}
              {hasSubscriptions && (
                <div className="bg-white rounded-xl border-2 border-purple-200 p-6 mb-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Repeat className="w-5 h-5 text-purple-600" />
                    <h3 className="text-lg font-bold text-gray-900">Auto-Pay Mandate Setup</h3>
                  </div>

                  <div className="space-y-3 mb-5">
                    {subscriptionItems.map(item => {
                      const subConfig = getSubConfig(item.id);
                      return (
                        <div key={item.id} className="bg-purple-50 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-gray-900">{item.name}</h4>
                            <span className="text-sm font-bold text-purple-700">
                              {subConfig?.price_per_delivery?.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}/delivery
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2 text-xs">
                            <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded font-medium">
                              {subConfig?.plan_label}
                            </span>
                            <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded font-medium">
                              {subConfig?.delivery_label}
                            </span>
                            <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded font-medium">
                              Qty: {subConfig?.quantity || item.quantity}
                            </span>
                            {subConfig?.discount > 0 && (
                              <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded font-medium">
                                {subConfig.discount}% savings
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-700 mb-4">
                    A UPI auto-pay mandate will be created via Pine Labs. You'll authorize the recurring payment through your UPI app.
                    For recurring plans, Pine Labs handles all future debits automatically.
                  </div>

                  <button
                    onClick={handleSubscriptionPay}
                    className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold text-lg hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Repeat className="w-5 h-5" />
                    Setup Auto-Pay Mandate
                  </button>
                </div>
              )}

              {/* Regular Payment (SmartPay Agent) — only show if there are regular items or if no subscriptions */}
              {(regularItems.length > 0 || !hasSubscriptions) && (
                <SmartPayPanel
                  cartItems={regularItems.length > 0 ? regularItems : cartItems}
                  cartTotal={regularItems.length > 0 ? regularItems.reduce((sum, i) => sum + Number(i.subtotal), 0) : cartTotal}
                  onPaymentSelect={handlePaymentSelect}
                  autoPay={isAutoPay}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
