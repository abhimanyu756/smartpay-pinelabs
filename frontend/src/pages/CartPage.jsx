import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight, Minus, Plus, Repeat, X as XIcon } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

// Helper to get subscription config for a product
function getSubConfig(productId) {
  try {
    const raw = localStorage.getItem(`smartpay_sub_config_${productId}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function removeSubConfig(productId) {
  localStorage.removeItem(`smartpay_sub_config_${productId}`);
}

export default function CartPage() {
  const { cartItems, cartTotal, cartCount, fetchCart, removeFromCart, updateQuantity, clearCartItems } = useCart();
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleRemoveSubscription = (productId) => {
    removeSubConfig(productId);
    forceUpdate(n => n + 1);
  };

  const handleClearAll = () => {
    // Also clear all subscription configs
    cartItems.forEach(item => removeSubConfig(item.id));
    clearCartItems();
  };

  const handleRemoveItem = (productId) => {
    removeSubConfig(productId);
    removeFromCart(productId);
  };

  // Check if any cart items have subscription configs
  const hasSubscriptionItems = cartItems.some(item => getSubConfig(item.id));

  if (cartCount === 0) {
    return (
      <div className="text-center py-20">
        <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-6">Add some products to see SmartPay magic!</p>
        <button
          onClick={() => navigate('/')}
          className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 transition-colors cursor-pointer"
        >
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Shopping Cart ({cartCount} items)</h1>
        <button
          onClick={handleClearAll}
          className="text-sm text-red-500 hover:text-red-700 flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" /> Clear Cart
        </button>
      </div>

      <div className="space-y-4 mb-8">
        {cartItems.map(item => {
          const subConfig = getSubConfig(item.id);
          return (
            <div key={item.id} className={`bg-white rounded-xl border p-4 flex flex-col gap-3 ${subConfig ? 'border-purple-300 ring-1 ring-purple-200' : 'border-gray-200'}`}>
              <div className="flex items-center gap-4">
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-20 h-20 object-cover rounded-lg"
                  onError={(e) => {
                    e.target.src = `https://placehold.co/80x80/e2e8f0/64748b?text=${encodeURIComponent(item.name.charAt(0))}`;
                  }}
                />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{item.name}</h3>
                  <p className="text-sm text-gray-500">{item.merchant_name} &middot; {item.category}</p>
                  <p className="text-lg font-bold text-gray-900 mt-1">
                    {Number(item.price).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-medium">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button
                  onClick={() => handleRemoveItem(item.id)}
                  className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>

              {/* Subscription badge */}
              {subConfig && (
                <div className="bg-purple-50 rounded-lg p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Repeat className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-800">
                      Subscription: {subConfig.plan_label} &middot; {subConfig.delivery_label}
                    </span>
                    {subConfig.discount > 0 && (
                      <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                        {subConfig.discount}% off
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleRemoveSubscription(item.id)}
                    className="text-purple-400 hover:text-red-500 cursor-pointer"
                    title="Remove subscription, keep as one-time purchase"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Cart Summary */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-600">Subtotal</span>
          <span className="text-2xl font-bold text-gray-900">
            {cartTotal.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
          </span>
        </div>

        {hasSubscriptionItems && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-4">
            <p className="text-sm text-purple-700 font-medium flex items-center gap-2">
              <Repeat className="w-4 h-4" />
              Your cart has subscription items. A UPI auto-pay mandate will be set up at checkout.
            </p>
          </div>
        )}

        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-4">
          <p className="text-sm text-emerald-700 font-medium">
            SmartPay Agent will find the best payment method at checkout to maximize your savings!
          </p>
        </div>
        <button
          onClick={() => navigate(isLoggedIn ? '/checkout' : '/login?redirect=/checkout')}
          className="w-full bg-emerald-600 text-white py-3 rounded-lg font-semibold text-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isLoggedIn ? 'Proceed to Checkout' : 'Login to Checkout'}
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
