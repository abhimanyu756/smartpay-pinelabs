import { ShoppingCart, Check, Repeat, Eye } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import SubscribeModal from './SubscribeModal';
import ProductDetailModal from './ProductDetailModal';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const [showSubscribe, setShowSubscribe] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  const handleAdd = async (e) => {
    e.stopPropagation();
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

  // Extract short nutrition info from description
  const desc = product.description || '';
  const proteinMatch = desc.match(/Protein (\d+g)/);
  const caloriesMatch = desc.match(/Calories (\d+ kcal)/);

  return (
    <>
      <div
        className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col group cursor-pointer"
        onClick={() => setShowDetail(true)}
      >
        <div className="aspect-4/3 bg-gray-100 overflow-hidden relative">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.target.src = `https://placehold.co/400x300/e2e8f0/64748b?text=${encodeURIComponent(product.name)}`;
            }}
          />
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
            <div className="bg-white/90 backdrop-blur-sm rounded-full p-3 opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-75 group-hover:scale-100 shadow-lg">
              <Eye className="w-5 h-5 text-gray-700" />
            </div>
          </div>
          {/* Quick nutrition badge */}
          {proteinMatch && (
            <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-full px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-sm">
              {proteinMatch[1]} protein
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${categoryColors[product.category] || 'bg-gray-100 text-gray-600'}`}>
              {product.category}
            </span>
            <span className="text-xs text-gray-400">{product.merchant_name}</span>
          </div>
          <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">{product.name}</h3>
          <p className="text-xs text-gray-500 mb-3 line-clamp-2 flex-1">{product.description}</p>

          {/* Nutrition quick stats */}
          {(proteinMatch || caloriesMatch) && (
            <div className="flex gap-2 mb-3">
              {proteinMatch && (
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                  {proteinMatch[1]}
                </span>
              )}
              {caloriesMatch && (
                <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  {caloriesMatch[1]}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between mt-auto">
            <span className="text-lg font-bold text-gray-900">
              {Number(product.price).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={(e) => { e.stopPropagation(); setShowSubscribe(true); }}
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

      {showDetail && (
        <ProductDetailModal
          product={product}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  );
}
