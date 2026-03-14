import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Zap, Package, Repeat, User, LogOut, Bot, TrendingDown } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import AISettingsModal from './AISettingsModal';

export default function Navbar() {
  const { cartCount } = useCart();
  const { user, isLoggedIn, logout } = useAuth();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-linear-to-r from-emerald-500 to-teal-600 p-2 rounded-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">SmartPay</span>
            <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">AI Agent</span>
          </Link>

          <div className="flex items-center gap-5">
            <Link to="/" className="text-gray-600 hover:text-gray-900 text-sm font-medium">
              Products
            </Link>
            {isLoggedIn && (
              <>
                <Link to="/orders" className="flex items-center gap-1 text-gray-600 hover:text-gray-900 text-sm font-medium">
                  <Package className="w-4 h-4" />
                  Orders
                </Link>
                <Link to="/subscriptions" className="flex items-center gap-1 text-gray-600 hover:text-gray-900 text-sm font-medium">
                  <Repeat className="w-4 h-4" />
                  Subscriptions
                </Link>
                <Link to="/savings" className="flex items-center gap-1 text-gray-600 hover:text-gray-900 text-sm font-medium">
                  <TrendingDown className="w-4 h-4" />
                  Savings
                </Link>
                <button 
                  onClick={() => setIsSettingsOpen(true)}
                  className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 text-sm font-medium bg-emerald-50 px-2 py-1 rounded"
                >
                  <Bot className="w-4 h-4" />
                  AI Settings
                </button>
              </>
            )}
            <Link to="/cart" className="relative flex items-center gap-1 text-gray-600 hover:text-gray-900">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-3 bg-emerald-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full font-bold">
                  {cartCount}
                </span>
              )}
            </Link>

            {isLoggedIn ? (
              <div className="flex items-center gap-3 ml-2 border-l pl-4 border-gray-200">
                <span className="text-sm font-medium text-gray-700">{user.name?.split(' ')[0]}</span>
                <button
                  onClick={logout}
                  className="text-gray-400 hover:text-red-500 cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
              >
                <User className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
      <AISettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </nav>
  );
}
