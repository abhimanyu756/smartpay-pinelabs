import { ShoppingCart, Check, Repeat } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import SubscribeModal from './SubscribeModal';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const [showSubscribe, setShowSubscribe] = useState(false);

  const handleAdd = async () => {
    await addToCart(product.id);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const categoryColors = {
    oats: 'bg-amber-100 text-amber-700',
    chicken: 'bg-red-100 text-red-700',
    paneer: 'bg-yellow-100 text-yellow-700',
    yogurt: 'bg-purple-100 text-purple-700',
    meals: 'bg-green-100 text-green-700'
  };

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200 flex flex-col">
        <div className="aspect-4/3 bg-gray-100 overflow-hidden">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.target.src = `https://placehold.co/400x300/e2e8f0/64748b?text=${encodeURIComponent(product.name)}`;
            }}
          />
        </div>
        <div className="p-4 flex flex-col flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${categoryColors[product.category] || 'bg-gray-100 text-gray-600'}`}>
              {product.category}
            </span>
            <span className="text-xs text-gray-400">{product.merchant_name}</span>
          </div>
          <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">{product.name}</h3>
          <p className="text-xs text-gray-500 mb-3 line-clamp-3 flex-1">{product.description}</p>
          <div className="flex items-center justify-between mt-auto">
            <span className="text-lg font-bold text-gray-900">
              {Number(product.price).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setShowSubscribe(true)}
                className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors cursor-pointer"
                title="Subscribe"
              >
                <Repeat className="w-3.5 h-3.5" />
                Subscribe
              </button>
              <button
                onClick={handleAdd}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                  added
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {added ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                {added ? 'Added!' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {showSubscribe && (
        <SubscribeModal
          product={product}
          onClose={() => setShowSubscribe(false)}
        />
      )}
    </>
  );
}
