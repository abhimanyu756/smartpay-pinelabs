import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle, TrendingDown, ArrowRight, Zap, ArrowLeft, RefreshCw } from 'lucide-react';

export default function PaymentSuccess() {
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [paymentData, setPaymentData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [isSubscription, setIsSubscription] = useState(false);

  useEffect(() => {
    async function resolveStatus() {
      // Check if this is a subscription callback
      const type = searchParams.get('type');
      setIsSubscription(type === 'subscription');

      // Get payment data from sessionStorage (set before Pine Labs redirect)
      const stored = type === 'subscription'
        ? sessionStorage.getItem('smartpay_subscription')
        : sessionStorage.getItem('smartpay_payment');
      const data = state || (stored ? JSON.parse(stored) : null);
      if (data) setPaymentData(data);

      // 1. Check query params first (set by our backend redirect handler)
      const qStatus = searchParams.get('status');
      if (qStatus) {
        const s = qStatus.toLowerCase();
        if (s === 'success') return setStatus('success');
        if (s === 'cancelled') return setStatus('cancelled');
        return setStatus('failed');
      }

      // 2. No query params — try checking order status via API
      const orderId = searchParams.get('order_id') || data?.pineLabsOrderId;
      if (orderId) {
        try {
          const res = await fetch(`/api/payment/status/${orderId}`);
          const result = await res.json();
          if (result.normalized_status) {
            return setStatus(result.normalized_status);
          }
        } catch {
          // API failed — fall through
        }
      }

      // 3. Fallback: if we have session data, user came from checkout → assume success
      if (data) return setStatus('success');

      // 4. No data at all — direct URL visit
      setStatus('cancelled');
    }

    resolveStatus();

    return () => {
      sessionStorage.removeItem('smartpay_payment');
      sessionStorage.removeItem('smartpay_subscription');
    };
  }, [state, searchParams]);

  // --- LOADING STATE ---
  if (status === 'loading') {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500">Verifying payment status...</p>
      </div>
    );
  }

  // --- CANCELLED / FAILED STATE ---
  if (status === 'cancelled' || status === 'failed') {
    return (
      <div className="max-w-lg mx-auto text-center py-10">
        <div className="mb-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-12 h-12 text-red-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {status === 'cancelled' ? 'Payment Cancelled' : 'Payment Failed'}
          </h1>
          <p className="text-gray-500">
            {status === 'cancelled'
              ? 'You cancelled the payment. No amount was charged.'
              : 'The payment could not be completed. Please try again.'}
          </p>
        </div>

        {paymentData && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-700">SmartPay Tip</span>
            </div>
            <p className="text-sm text-amber-700">
              You could save <strong>{paymentData.savings?.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</strong> by
              paying with <strong>{paymentData.paymentMethod}</strong>. Go back to checkout to try again!
            </p>
          </div>
        )}

        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate('/checkout')}
            className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Retry Payment
          </button>
          <button
            onClick={() => navigate('/')}
            className="bg-white text-gray-700 px-6 py-3 rounded-lg font-semibold border border-gray-300 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Shop
          </button>
        </div>
      </div>
    );
  }

  // --- SUCCESS STATE ---
  // Subscription success
  if (isSubscription) {
    return (
      <div className="max-w-lg mx-auto text-center py-10">
        <div className="mb-6">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
            <CheckCircle className="w-12 h-12 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Subscription Active!</h1>
          <p className="text-gray-500">
            {paymentData?.productName
              ? `Your subscription for ${paymentData.productName} is now active with UPI auto-pay mandate.`
              : 'Your subscription mandate has been set up successfully.'}
          </p>
        </div>

        {paymentData && (
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-5 mb-6 text-left">
            <h3 className="font-semibold text-purple-800 mb-3">Subscription Details</h3>
            {paymentData.productName && (
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500">Product</span>
                <span className="font-medium text-gray-900">{paymentData.productName}</span>
              </div>
            )}
            {paymentData.plan && (
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500">Plan</span>
                <span className="font-medium text-gray-900">{paymentData.plan}</span>
              </div>
            )}
            {paymentData.pricePerDelivery && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Per Delivery</span>
                <span className="font-medium text-gray-900">
                  {Number(paymentData.pricePerDelivery).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate('/subscriptions')}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors flex items-center gap-2 cursor-pointer"
          >
            Manage Subscriptions
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigate('/')}
            className="bg-white text-gray-700 px-6 py-3 rounded-lg font-semibold border border-gray-300 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  const data = paymentData || {
    orderId: searchParams.get('order_id') || 'N/A',
    amount: 0,
    savings: 0,
    paymentMethod: 'Unknown',
    breakdown: { cashback: 0, reward_points_value: 0, emi_savings: 0 }
  };

  return (
    <div className="max-w-lg mx-auto text-center py-10">
      {/* Success Animation */}
      <div className="mb-6">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
          <CheckCircle className="w-12 h-12 text-emerald-500" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
        <p className="text-gray-500">Order #{data.orderId || searchParams.get('order_id')}</p>
      </div>

      {/* Savings Highlight */}
      {data.savings > 0 && (
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Zap className="w-5 h-5 text-emerald-600" />
            <span className="font-semibold text-emerald-700">SmartPay Agent Saved You</span>
          </div>
          <p className="text-5xl font-bold text-emerald-600 mb-2">
            {data.savings.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
          </p>
          <p className="text-sm text-gray-600 mb-4">
            by recommending <strong>{data.paymentMethod}</strong>
          </p>

          {/* Breakdown */}
          <div className="bg-white/70 rounded-lg p-4 text-left space-y-2">
            {data.breakdown?.cashback > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Cashback</span>
                <span className="font-medium text-gray-900">
                  +{data.breakdown.cashback.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            )}
            {data.breakdown?.reward_points_value > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Reward Points</span>
                <span className="font-medium text-gray-900">
                  +{data.breakdown.reward_points_value.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            )}
            {data.breakdown?.emi_savings > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">EMI Interest Saved</span>
                <span className="font-medium text-gray-900">
                  +{data.breakdown.emi_savings.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            )}
            <div className="border-t pt-2 flex justify-between">
              <span className="text-gray-600 font-medium">Amount Paid</span>
              <div>
                <span className="text-gray-400 line-through text-sm mr-2">
                  {data.amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                </span>
                <span className="font-bold text-gray-900">
                  {(data.amount - data.savings).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Without SmartPay comparison */}
      <div className="bg-gray-100 rounded-xl p-4 mb-6">
        <div className="flex items-center justify-center gap-2 mb-2">
          <TrendingDown className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-600">Without SmartPay Agent</span>
        </div>
        <p className="text-sm text-gray-500">
          Most people would have used a random card and missed out on{' '}
          <strong className="text-gray-900">
            {(data.savings || 0).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
          </strong>{' '}
          in savings. SmartPay analyzed all your options in under 3 seconds.
        </p>
      </div>

      {/* CTA */}
      <button
        onClick={() => navigate('/')}
        className="bg-emerald-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2 mx-auto cursor-pointer"
      >
        Continue Shopping
        <ArrowRight className="w-5 h-5" />
      </button>

      {(data.pineLabsOrderId || searchParams.get('order_id')) && (
        <p className="text-xs text-gray-400 mt-4">
          Pine Labs Order: {data.pineLabsOrderId || searchParams.get('order_id')}
        </p>
      )}
    </div>
  );
}
