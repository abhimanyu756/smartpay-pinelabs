import { X, ShoppingCart, Check, Repeat, Star, Truck, Shield } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import SubscribeModal from './SubscribeModal';

export default function ProductDetailModal({ product, onClose }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const [showSubscribe, setShowSubscribe] = useState(false);

  if (!product) return null;

  const handleAdd = async () => {
    await addToCart(product.id);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  // Parse nutrition from description
  const desc = product.description || '';
  const nutritionMatch = desc.match(/Per (?:100g|serving[^:]*): (.+?)(?:\.|$)/);
  const nutritionText = nutritionMatch ? nutritionMatch[1] : null;
  const nutritionItems = nutritionText
    ? nutritionText.split('|').map(s => {
        const parts = s.trim().split(' ');
        return { label: parts.slice(0, -1).join(' '), value: parts[parts.length - 1] };
      })
    : [];

  // Extract ingredients
  const ingredientsMatch = desc.match(/Ingredients: (.+?)(?:Per |$)/);
  const ingredientsText = ingredientsMatch ? ingredientsMatch[1].trim().replace(/\.\s*$/, '') : null;

  // Extract special attributes
  const attributes = [];
  if (desc.toLowerCase().includes('gluten-free')) attributes.push('Gluten-Free');
  if (desc.toLowerCase().includes('vegan')) attributes.push('Vegan');
  if (desc.toLowerCase().includes('no added sugar')) attributes.push('No Added Sugar');
  if (desc.toLowerCase().includes('no preservatives')) attributes.push('No Preservatives');
  if (desc.toLowerCase().includes('keto')) attributes.push('Keto-Friendly');
  if (desc.toLowerCase().includes('antibiotic-free')) attributes.push('Antibiotic-Free');
  if (desc.toLowerCase().includes('no artificial')) attributes.push('No Artificial Flavors');
  if (desc.toLowerCase().includes('no msg')) attributes.push('No MSG');

  const categoryColors = {
    oats: 'bg-amber-100 text-amber-700',
    chicken: 'bg-red-100 text-red-700',
    paneer: 'bg-yellow-100 text-yellow-700',
    yogurt: 'bg-purple-100 text-purple-700',
    meals: 'bg-green-100 text-green-700'
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
        <div
          className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          {/* Image */}
          <div className="relative">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-64 object-cover rounded-t-2xl"
              onError={(e) => {
                e.target.src = `https://placehold.co/600x300/e2e8f0/64748b?text=${encodeURIComponent(product.name)}`;
              }}
            />
            <button
              onClick={onClose}
              className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm p-2 rounded-full hover:bg-white transition-colors cursor-pointer shadow-lg"
            >
              <X className="w-5 h-5 text-gray-700" />
            </button>
            <div className="absolute bottom-3 left-3 flex gap-2">
              <span className={`text-xs px-3 py-1 rounded-full font-medium backdrop-blur-sm ${categoryColors[product.category] || 'bg-gray-100 text-gray-600'}`}>
                {product.category}
              </span>
              <span className="text-xs px-3 py-1 rounded-full font-medium bg-white/90 text-gray-600 backdrop-blur-sm">
                {product.merchant_name}
              </span>
            </div>
          </div>

          <div className="p-6">
            {/* Title & Price */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <h2 className="text-xl font-bold text-gray-900">{product.name}</h2>
              <span className="text-2xl font-bold text-gray-900 whitespace-nowrap">
                {Number(product.price).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
              </span>
            </div>

            {/* Attributes */}
            {attributes.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {attributes.map(attr => (
                  <span key={attr} className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full font-medium border border-emerald-200">
                    {attr}
                  </span>
                ))}
              </div>
            )}

            {/* Nutrition Grid */}
            {nutritionItems.length > 0 && (
              <div className="mb-5">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Nutrition Facts</h3>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {nutritionItems.map((item, idx) => (
                    <div key={idx} className="bg-gray-50 rounded-lg p-2.5 text-center">
                      <p className="text-lg font-bold text-gray-900">{item.value}</p>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wide">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ingredients */}
            {ingredientsText && (
              <div className="mb-5">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Ingredients</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{ingredientsText}</p>
              </div>
            )}

            {/* Trust Badges */}
            <div className="flex gap-4 mb-6 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <span>Quality Assured</span>
              </div>
              <div className="flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-blue-500" />
                <span>Fresh Delivery</span>
              </div>
              <div className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-500" />
                <span>Top Rated</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => setShowSubscribe(true)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors cursor-pointer border border-purple-200"
              >
                <Repeat className="w-4 h-4" />
                Subscribe & Save
              </button>
              <button
                onClick={handleAdd}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  added
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {added ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                {added ? 'Added to Cart!' : 'Add to Cart'}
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
