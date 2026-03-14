import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getOrders } from '../services/api';
import {
  TrendingUp, ArrowLeft, IndianRupee, ShoppingBag,
  CreditCard, PiggyBank, Award, Sparkles
} from 'lucide-react';
import api from '../services/api';

export default function Savings() {
  const { user, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [savingsData, setSavingsData] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }

    Promise.all([
      api.get(`/payment/savings/${user.id}`).then(r => r.data),
      getOrders(user.id)
    ])
      .then(([savings, ordersList]) => {
        setSavingsData(savings);
        setOrders(ordersList.filter(o => o.status === 'completed'));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isLoggedIn, user, navigate]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-10">
        <div className="space-y-6">
          <div className="h-48 bg-gray-200 rounded-2xl animate-pulse" />
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-28 bg-gray-200 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const totalSavings = Number(savingsData?.total_savings || 0);
  const totalSpent = Number(savingsData?.total_spent || 0);
  const totalTransactions = Number(savingsData?.total_transactions || 0);
  const savingsRate = totalSpent > 0 ? ((totalSavings / totalSpent) * 100).toFixed(1) : 0;

  // Build cumulative savings over orders (reverse chronological → chronological)
  const chronologicalOrders = [...orders].reverse();
  let cumulative = 0;
  const cumulativeData = chronologicalOrders.map(order => {
    cumulative += Number(order.savings || 0);
    return { orderId: order.order_id, savings: Number(order.savings || 0), cumulative, date: order.created_at };
  });
  const maxCumulative = cumulative || 1;

  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Shop
      </button>

      {/* Hero Card */}
      <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 rounded-2xl p-8 text-white mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-yellow-300" />
            <span className="text-sm font-medium bg-white/20 px-3 py-1 rounded-full">SmartPay Savings</span>
          </div>
          <h1 className="text-4xl font-bold mb-2">
            {totalSavings.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
          </h1>
          <p className="text-emerald-100 text-lg">Total saved with SmartPay Agent</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <ShoppingBag className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm text-gray-500">Total Orders</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{totalTransactions}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-purple-100 p-2 rounded-lg">
              <IndianRupee className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-sm text-gray-500">Total Spent</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {totalSpent.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-emerald-100 p-2 rounded-lg">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-sm text-gray-500">Savings Rate</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{savingsRate}%</p>
        </div>
      </div>

      {/* Cumulative Savings Chart */}
      {cumulativeData.length > 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
          <h2 className="font-bold text-gray-900 mb-1">Cumulative Savings</h2>
          <p className="text-sm text-gray-500 mb-6">Your savings growth over time</p>

          <div className="relative h-48 flex items-end gap-1">
            {cumulativeData.map((point, idx) => {
              const height = (point.cumulative / maxCumulative) * 100;
              return (
                <div
                  key={idx}
                  className="flex-1 group relative"
                  style={{ minWidth: '24px', maxWidth: '60px' }}
                >
                  <div
                    className="bg-gradient-to-t from-emerald-500 to-emerald-400 rounded-t-md transition-all duration-300 hover:from-emerald-600 hover:to-emerald-500 cursor-pointer"
                    style={{ height: `${Math.max(height, 4)}%` }}
                  />
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    <p className="font-semibold">
                      {point.cumulative.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                    </p>
                    <p className="text-gray-300">
                      +{point.savings.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })} this order
                    </p>
                    <p className="text-gray-400 text-[10px]">
                      {new Date(point.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between mt-2 text-xs text-gray-400">
            <span>
              {cumulativeData.length > 0 && new Date(cumulativeData[0].date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
            <span>
              {cumulativeData.length > 1 && new Date(cumulativeData[cumulativeData.length - 1].date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center mb-8">
          <PiggyBank className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-2">No savings yet</h3>
          <p className="text-gray-500 mb-6">Make your first purchase to start tracking savings!</p>
          <button
            onClick={() => navigate('/')}
            className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 cursor-pointer"
          >
            Start Shopping
          </button>
        </div>
      )}

      {/* Order-wise Savings Breakdown */}
      {orders.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-bold text-gray-900 mb-1">Savings by Order</h2>
          <p className="text-sm text-gray-500 mb-4">How much you saved on each order</p>

          <div className="space-y-3">
            {orders.map(order => {
              const orderSavings = Number(order.savings || 0);
              const orderAmount = Number(order.total_amount || 0);
              const pct = orderAmount > 0 ? ((orderSavings / orderAmount) * 100).toFixed(1) : 0;

              return (
                <div key={order.order_id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="bg-emerald-100 p-2 rounded-lg shrink-0">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {order.payment_method || 'Payment'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(order.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                      {' · '}
                      {orderAmount.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-600">
                      {orderSavings > 0
                        ? `+${orderSavings.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}`
                        : '-'
                      }
                    </p>
                    {orderSavings > 0 && (
                      <p className="text-xs text-gray-400">{pct}% saved</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AI Badge */}
      <div className="mt-8 text-center">
        <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-2">
          <Award className="w-4 h-4 text-emerald-600" />
          <span className="text-sm text-emerald-700 font-medium">
            Savings powered by SmartPay AI Agent
          </span>
        </div>
      </div>
    </div>
  );
}
