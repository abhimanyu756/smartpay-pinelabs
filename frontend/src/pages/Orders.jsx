import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Clock, CheckCircle, XCircle, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { getOrders } from '../services/api';

const statusConfig = {
  completed: { label: 'Completed', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  created: { label: 'Processing', color: 'bg-blue-100 text-blue-700', icon: Clock },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700', icon: XCircle },
  failed: { label: 'Failed', color: 'bg-red-100 text-red-700', icon: XCircle },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-10">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/4" />
            </div>
          ))}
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

      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">No orders yet</h2>
          <p className="text-gray-500 mb-6">Start shopping to see your order history here</p>
          <button
            onClick={() => navigate('/')}
            className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => {
            const config = statusConfig[order.status] || statusConfig.created;
            const StatusIcon = config.icon;
            const isExpanded = expandedOrder === order.order_id;

            return (
              <div key={order.order_id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <button
                  onClick={() => setExpandedOrder(isExpanded ? null : order.order_id)}
                  className="w-full p-5 text-left cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <Package className="w-5 h-5 text-gray-400" />
                      <span className="font-mono text-sm text-gray-500">{order.order_id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 ${config.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {config.label}
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-500">
                      {new Date(order.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                      {order.payment_method && (
                        <span className="ml-2 text-gray-400">via {order.payment_method}</span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-gray-900">
                        {Number(order.total_amount).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                      </span>
                      {Number(order.savings) > 0 && (
                        <span className="ml-2 text-xs text-emerald-600 font-medium">
                          Saved {Number(order.savings).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                {isExpanded && order.items && order.items.length > 0 && (
                  <div className="border-t px-5 py-4 bg-gray-50">
                    <div className="space-y-3">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <img
                            src={item.image_url}
                            alt={item.product_name}
                            className="w-10 h-10 object-cover rounded-lg"
                            onError={(e) => {
                              e.target.src = `https://placehold.co/40x40/e2e8f0/64748b?text=${encodeURIComponent(item.product_name?.charAt(0) || '?')}`;
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{item.product_name}</p>
                            <p className="text-xs text-gray-400">{item.merchant_name} &middot; Qty: {item.quantity}</p>
                          </div>
                          <span className="text-sm font-medium text-gray-700">
                            {Number(item.subtotal).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                          </span>
                        </div>
                      ))}
                    </div>
                    {order.pine_labs_order_id && (
                      <p className="text-xs text-gray-400 mt-3 pt-3 border-t">
                        Pine Labs: {order.pine_labs_order_id}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
