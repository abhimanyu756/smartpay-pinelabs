import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Check, Repeat, Minus, Plus, LogIn, ShoppingCart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const plans = [
  { key: 'weekly', label: 'Weekly', discount: 0 },
  { key: 'monthly', label: 'Monthly', discount: 5 },
  { key: '3month', label: '3 Months', discount: 8 },
  { key: '6month', label: '6 Months', discount: 12 },
  { key: 'yearly', label: 'Yearly', discount: 15 },
];

const deliveryPatterns = [
  { key: 'daily', label: 'Every Day', desc: 'Get it delivered daily' },
  { key: 'alternate_days', label: 'Alternate Days', desc: 'Mon, Wed, Fri...' },
  { key: 'weekly', label: 'Once a Week', desc: 'Pick a day each week' },
  { key: 'same_daily', label: 'Same Item Daily', desc: 'Same product every day' },
];

export default function SubscribeModal({ product, onClose }) {
  const { user, isLoggedIn } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const [selectedPattern, setSelectedPattern] = useState('daily');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const discount = plans.find(p => p.key === selectedPlan)?.discount || 0;
  const pricePerDelivery = Number(product.price) * quantity * (1 - discount / 100);

  const handleSubscribe = async () => {
    setSubmitting(true);
    try {
      // Store subscription config in localStorage keyed by product_id
      const subConfig = {
        product_id: product.id,
        product_name: product.name,
        plan: selectedPlan,
        plan_label: plans.find(p => p.key === selectedPlan)?.label,
        delivery_pattern: selectedPattern,
        delivery_label: deliveryPatterns.find(p => p.key === selectedPattern)?.label,
        quantity,
        discount,
        price_per_delivery: pricePerDelivery,
        original_price: Number(product.price)
      };
      localStorage.setItem(`smartpay_sub_config_${product.id}`, JSON.stringify(subConfig));

      // Add product to cart with the subscription quantity
      await addToCart(product.id);

      // Show success briefly, then navigate to cart
      setSuccess(true);
      setTimeout(() => {
        onClose();
        navigate('/cart');
      }, 1000);
    } catch (err) {
      console.error('Failed to add subscription to cart:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Not logged in — show login prompt
  if (!isLoggedIn) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center" onClick={e => e.stopPropagation()}>
          <LogIn className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Login Required</h3>
          <p className="text-gray-500 mb-6">
            Please login or create an account to subscribe to products. We need your details for UPI mandate registration.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => { onClose(); navigate('/login'); }}
              className="bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-emerald-700 cursor-pointer"
            >
              Login
            </button>
            <button
              onClick={() => { onClose(); navigate('/register'); }}
              className="bg-white text-gray-700 px-6 py-2.5 rounded-lg font-medium border border-gray-300 hover:bg-gray-50 cursor-pointer"
            >
              Register
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center" onClick={e => e.stopPropagation()}>
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShoppingCart className="w-8 h-8 text-emerald-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Added to Cart!</h3>
          <p className="text-gray-500">
            {product.name} subscription added. Taking you to cart...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <div className="flex items-center gap-2">
            <Repeat className="w-5 h-5 text-purple-600" />
            <h2 className="text-lg font-bold text-gray-900">Subscribe & Save</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Product Info */}
          <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-14 h-14 object-cover rounded-lg"
              onError={(e) => {
                e.target.src = `https://placehold.co/56x56/e2e8f0/64748b?text=${encodeURIComponent(product.name.charAt(0))}`;
              }}
            />
            <div>
              <h3 className="font-semibold text-gray-900 text-sm">{product.name}</h3>
              <p className="text-sm text-gray-500">
                {Number(product.price).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })} each
              </p>
            </div>
          </div>

          {/* Subscribing as */}
          <div className="bg-emerald-50 rounded-lg p-3 text-sm">
            Subscribing as <strong>{user.name}</strong> ({user.email})
          </div>

          {/* Quantity */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Quantity per delivery</label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-9 h-9 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-lg font-bold w-8 text-center">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-9 h-9 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Plan Selection */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Subscription Plan</label>
            <div className="grid grid-cols-3 gap-2">
              {plans.map(plan => (
                <button
                  key={plan.key}
                  onClick={() => setSelectedPlan(plan.key)}
                  className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                    selectedPlan === plan.key
                      ? 'border-purple-500 bg-purple-50 ring-1 ring-purple-500'
                      : 'border-gray-200 hover:border-purple-300'
                  }`}
                >
                  <div className="text-sm font-semibold text-gray-900">{plan.label}</div>
                  {plan.discount > 0 && (
                    <div className="text-xs text-emerald-600 font-medium mt-0.5">Save {plan.discount}%</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Delivery Pattern */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Delivery Frequency</label>
            <div className="space-y-2">
              {deliveryPatterns.map(pattern => (
                <button
                  key={pattern.key}
                  onClick={() => setSelectedPattern(pattern.key)}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedPattern === pattern.key
                      ? 'border-purple-500 bg-purple-50 ring-1 ring-purple-500'
                      : 'border-gray-200 hover:border-purple-300'
                  }`}
                >
                  <div className="text-sm font-semibold text-gray-900">{pattern.label}</div>
                  <div className="text-xs text-gray-500">{pattern.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Price Summary */}
          <div className="bg-purple-50 rounded-xl p-4">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-gray-600">Price per delivery</span>
              <div>
                {discount > 0 && (
                  <span className="text-sm text-gray-400 line-through mr-2">
                    {(Number(product.price) * quantity).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                  </span>
                )}
                <span className="text-lg font-bold text-gray-900">
                  {pricePerDelivery.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            </div>
            {discount > 0 && (
              <p className="text-xs text-emerald-600 font-medium text-right">
                You save {discount}% with {plans.find(p => p.key === selectedPlan)?.label} plan
              </p>
            )}
          </div>

          {/* UPI mandate info */}
          <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-700">
            A UPI auto-pay mandate will be created at checkout for recurring payments via Pine Labs. You'll authorize it through your UPI app.
          </div>

          {/* Add to Cart Button */}
          <button
            onClick={handleSubscribe}
            disabled={submitting}
            className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            <ShoppingCart className="w-4 h-4" />
            {submitting ? 'Adding to cart...' : 'Add Subscription to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
}
