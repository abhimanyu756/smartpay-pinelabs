import { useState, useEffect } from 'react';
import { getProducts } from '../services/api';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import { Zap, TrendingUp, Shield } from 'lucide-react';

const categories = [
  { key: 'all', label: 'All Products' },
  { key: 'oats', label: 'Protein Oats' },
  { key: 'chicken', label: 'Frozen Chicken' },
  { key: 'paneer', label: 'High Protein Paneer' },
  { key: 'yogurt', label: 'Greek Yogurt' },
  { key: 'meals', label: 'Protein Meals' },
  { key: 'protein_powder', label: 'Protein Powder' },
  { key: 'creatine', label: 'Creatine' },
  { key: 'fish_oil', label: 'Fish Oil' },
  { key: 'vitamins', label: 'Vitamins' },
  { key: 'vegetables', label: 'Fresh Vegetables' }
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const { fetchCart } = useCart();

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    setLoading(true);
    getProducts(activeCategory)
      .then(setProducts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [activeCategory]);

  return (
    <div>
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-8 mb-8 text-white">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-6 h-6" />
            <span className="text-sm font-semibold bg-white/20 px-3 py-1 rounded-full">AI-Powered Checkout</span>
          </div>
          <h1 className="text-3xl font-bold mb-3">Fuel your fitness, save at checkout</h1>
          <p className="text-emerald-100 text-lg mb-6">
            Order high-protein meals, oats, chicken & more — SmartPay Agent finds the payment method that saves you the most on every order.
          </p>
          <div className="flex gap-6">
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="w-4 h-4" />
              <span>Avg. ₹500+ saved per order</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Shield className="w-4 h-4" />
              <span>6 payment methods compared</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
              activeCategory === cat.key
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-emerald-300'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-gray-200" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-4 bg-gray-200 rounded w-2/3" />
                <div className="h-8 bg-gray-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
