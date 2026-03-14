import { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { TrendingDown, ShieldCheck, Sparkles, ReceiptText, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SavingsDashboard() {
  const { user, isLoggedIn } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/orders/${user.id}`)
        .then(res => setOrders(res.data))
        .catch(err => console.error('Failed to fetch orders', err))
        .finally(() => setLoading(false));
    }
  }, [user]);

  if (!isLoggedIn) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold mb-2">Please Login</h2>
        <p className="text-gray-500 mb-6">You need an account to view your savings.</p>
        <Link to="/login?redirect=/savings" className="bg-emerald-600 text-white px-6 py-2 rounded-lg font-medium inline-block hover:bg-emerald-700">
          Login
        </Link>
      </div>
    );
  }

  if (loading) {
    return <div className="text-center py-20">Loading your savings...</div>;
  }

  const totalSpent = orders.reduce((sum, order) => sum + Number(order.total_amount), 0);
  const totalSaved = orders.reduce((sum, order) => sum + Number(order.savings), 0);
  const aiOrders = orders.filter(o => o.ai_recommendation);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-8 border-b pb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">My Savings Dashboard</h1>
        <p className="text-gray-500">Track how much you've saved using SmartPay and Agentic Commerce.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-6 text-white shadow-lg overflow-hidden relative">
          <div className="absolute top-0 right-0 -mr-8 -mt-8 opacity-20">
            <TrendingDown className="w-32 h-32" />
          </div>
          <div className="relative z-10">
            <p className="text-emerald-50 font-medium mb-1">Total Lifetime Savings</p>
            <h2 className="text-4xl font-bold mb-4">
              {totalSaved.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
            </h2>
            <div className="bg-white/20 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-sm font-medium">
              <Sparkles className="w-4 h-4 text-yellow-300" />
              {((totalSaved / (totalSpent + totalSaved)) * 100 || 0).toFixed(1)}% Avg. Savings Rate
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
            <ReceiptText className="w-6 h-6" />
          </div>
          <p className="text-gray-500 font-medium mb-1">Total Spent</p>
          <h2 className="text-2xl font-bold text-gray-900">
            {totalSpent.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
          </h2>
          <p className="text-sm text-gray-400 mt-2">Across {orders.length} orders</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="text-gray-500 font-medium mb-1">AI Guided Payments</p>
          <h2 className="text-2xl font-bold text-gray-900">{aiOrders.length} Actions</h2>
          <p className="text-sm text-purple-600 font-medium mt-2 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Checked by SmartPay Guardrails
          </p>
        </div>
      </div>

      <h2 className="text-xl font-bold text-gray-900 mb-4">Recent AI Savings Insights</h2>
      
      {aiOrders.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-8 text-center text-gray-500 border border-gray-200">
          You haven't made any purchases yet! Start shopping to see AI insights.
        </div>
      ) : (
        <div className="space-y-4">
          {aiOrders.map((order) => (
            <div key={order.order_id} className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col md:flex-row gap-6 md:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded font-medium">#{order.order_id.substring(0, 8)}</span>
                  <span className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()}</span>
                </div>
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-sm mb-3 font-medium flex gap-2">
                  <Sparkles className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
                  {order.ai_recommendation || 'SmartPay Agent auto-paid within your configured threshold limit.'}
                </div>
                <div className="flex gap-4 text-sm text-gray-500">
                  <p>Method: <strong className="text-gray-900">{order.payment_method}</strong></p>
                  <p>&bull;</p>
                  <p>Order Total: <strong className="text-gray-900">₹{Number(order.total_amount).toFixed(0)}</strong></p>
                </div>
              </div>
              <div className="bg-emerald-50 rounded-xl px-6 py-4 text-center min-w-[150px] border border-emerald-100">
                <p className="text-xs text-emerald-600 font-bold uppercase tracking-wider mb-1">Saved</p>
                <p className="text-2xl font-bold text-emerald-600">
                  {Number(order.savings).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
