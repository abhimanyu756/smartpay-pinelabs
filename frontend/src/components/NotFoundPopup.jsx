import { X, SearchX } from 'lucide-react';
import { useEffect } from 'react';

export default function NotFoundPopup({ items, onClose }) {
  if (!items || items.length === 0) return null;

  // Auto-dismiss after 6 seconds
  useEffect(() => {
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed top-20 right-6 z-[90] animate-in slide-in-from-right">
      <div className="bg-white rounded-2xl shadow-2xl border border-amber-200 w-80 overflow-hidden">
        {/* Header */}
        <div className="bg-amber-50 px-4 py-3 flex items-center justify-between border-b border-amber-100">
          <div className="flex items-center gap-2">
            <SearchX className="w-4 h-4 text-amber-600" />
            <span className="text-sm font-semibold text-amber-800">Not Available</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-amber-100 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 text-amber-600" />
          </button>
        </div>

        {/* Items */}
        <div className="p-4 space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src={`https://placehold.co/48x48/fef3c7/92400e?text=${encodeURIComponent(item.charAt(0).toUpperCase())}`}
                  alt={item}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate capitalize">{item}</p>
                <p className="text-xs text-amber-600">Not found in our store</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 pb-4">
          <p className="text-xs text-gray-500">
            We carry: oats, chicken, paneer, yogurt & protein meals
          </p>
        </div>

        {/* Progress bar for auto-dismiss */}
        <div className="h-1 bg-amber-100">
          <div
            className="h-full bg-amber-400 rounded-full"
            style={{ animation: 'shrink 6s linear forwards' }}
          />
        </div>
        <style>{`
          @keyframes shrink { from { width: 100%; } to { width: 0%; } }
        `}</style>
      </div>
    </div>
  );
}
