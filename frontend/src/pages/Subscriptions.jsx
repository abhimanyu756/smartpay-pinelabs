import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Repeat, Pause, Play, X, Package, LogIn } from 'lucide-react';
import { getSubscriptions, pauseSubscription, resumeSubscription, cancelSubscription } from '../services/api';
import { useAuth } from '../context/AuthContext';

const planLabels = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  '3month': '3 Months',
  '6month': '6 Months',
  yearly: 'Yearly'
};

const deliveryLabels = {
  daily: 'Every Day',
  alternate_days: 'Alternate Days',
  weekly: 'Once a Week',
  same_daily: 'Same Item Daily'
};

const statusColors = {
  active: 'bg-emerald-100 text-emerald-700',
  paused: 'bg-amber-100 text-amber-700',
  cancelled: 'bg-red-100 text-red-700'
};

export default function Subscriptions() {
  const { user, isLoggedIn } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchSubs = () => {
    if (!user?.id) { setLoading(false); return; }
    getSubscriptions(user.id)
      .then(setSubscriptions)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchSubs(); }, [user?.id]);

  const handlePause = async (id) => {
    await pauseSubscription(id);
    fetchSubs();
  };

  const handleResume = async (id) => {
    await resumeSubscription(id);
    fetchSubs();
  };

  const handleCancel = async (id) => {
    await cancelSubscription(id);
    fetchSubs();
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-10">
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
              <div className="h-4 bg-gray-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="max-w-3xl mx-auto text-center py-20">
        <LogIn className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900 mb-2">Login Required</h2>
        <p className="text-gray-500 mb-6">Please login to view and manage your subscriptions</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate('/login')}
            className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 cursor-pointer"
          >
            Login
          </button>
          <button
            onClick={() => navigate('/register')}
            className="bg-white text-gray-700 px-6 py-3 rounded-lg font-medium border border-gray-300 hover:bg-gray-50 cursor-pointer"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Shop
      </button>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Subscriptions</h1>

      {subscriptions.length === 0 ? (
        <div className="text-center py-20">
          <Repeat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">No subscriptions yet</h2>
          <p className="text-gray-500 mb-6">Subscribe to your favorite protein foods for regular delivery</p>
          <button
            onClick={() => navigate('/')}
            className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {subscriptions.map(sub => (
            <div key={sub.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start gap-4">
                <img
                  src={sub.image_url}
                  alt={sub.product_name}
                  className="w-16 h-16 object-cover rounded-lg"
                  onError={(e) => {
                    e.target.src = `https://placehold.co/64x64/e2e8f0/64748b?text=${encodeURIComponent(sub.product_name?.charAt(0) || '?')}`;
                  }}
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold text-gray-900">{sub.product_name}</h3>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[sub.status] || statusColors.active}`}>
                      {sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mb-2">{sub.merchant_name}</p>

                  <div className="flex flex-wrap gap-3 text-xs text-gray-600 mb-3">
                    <span className="bg-gray-100 px-2 py-1 rounded">
                      {planLabels[sub.plan] || sub.plan}
                    </span>
                    <span className="bg-gray-100 px-2 py-1 rounded">
                      {deliveryLabels[sub.delivery_pattern] || sub.delivery_pattern}
                    </span>
                    <span className="bg-gray-100 px-2 py-1 rounded">
                      Qty: {sub.quantity}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-gray-900">
                        {Number(sub.price_per_delivery).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                      </span>
                      <span className="text-xs text-gray-400 ml-1">per delivery</span>
                      {Number(sub.original_price) > Number(sub.price_per_delivery) / sub.quantity && (
                        <span className="text-xs text-emerald-600 ml-2 font-medium">
                          {Math.round((1 - Number(sub.price_per_delivery) / (Number(sub.original_price) * sub.quantity)) * 100)}% off
                        </span>
                      )}
                    </div>

                    {sub.status !== 'cancelled' && (
                      <div className="flex gap-2">
                        {sub.status === 'active' ? (
                          <button
                            onClick={() => handlePause(sub.id)}
                            className="text-amber-600 hover:bg-amber-50 p-2 rounded-lg transition-colors cursor-pointer"
                            title="Pause"
                          >
                            <Pause className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleResume(sub.id)}
                            className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition-colors cursor-pointer"
                            title="Resume"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleCancel(sub.id)}
                          className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {sub.next_delivery && sub.status === 'active' && (
                    <p className="text-xs text-gray-400 mt-2">
                      Next delivery: {new Date(sub.next_delivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
