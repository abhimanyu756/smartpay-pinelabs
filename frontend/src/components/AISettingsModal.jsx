import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Bot, CreditCard, Save, X, AlertCircle } from 'lucide-react';

export default function AISettingsModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [threshold, setThreshold] = useState(10000);
  const [selectedCardId, setSelectedCardId] = useState('');
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch preferences and cards when opened
  useEffect(() => {
    if (!isOpen || !user) return;

    setLoading(true);
    setError('');
    
    Promise.all([
      axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/user/preferences/${user.id}`),
      axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/user/cards/${user.id}`)
    ])
    .then(([prefRes, cardRes]) => {
      const prefs = prefRes.data;
      setEnabled(prefs.ai_payment_enabled || false);
      setThreshold(prefs.ai_payment_threshold || 10000);
      setSelectedCardId(prefs.preferred_card_id || '');
      setCards(cardRes.data);
    })
    .catch(err => {
      console.error(err);
      setError('Failed to load your settings.');
    })
    .finally(() => setLoading(false));
  }, [isOpen, user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    if (enabled && !selectedCardId) {
      setError('Please select a payment method to allow auto-pay.');
      setSaving(false);
      return;
    }

    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/user/preferences/${user.id}`, {
        ai_payment_enabled: enabled,
        ai_payment_threshold: threshold,
        preferred_card_id: selectedCardId || null
      });
      setSuccess('Settings saved successfully!');
      setTimeout(() => {
        onClose();
        setSuccess('');
      }, 1500);
    } catch (err) {
      console.error(err);
      setError('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-emerald-600 to-teal-700 text-white">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5" />
            <h2 className="font-semibold text-lg">AI Auto-Pay Settings</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-6">
          {loading ? (
            <div className="py-8 text-center text-gray-500 animate-pulse">Loading settings...</div>
          ) : (
            <>
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <p>{error}</p>
                </div>
              )}
              
              {success && (
                <div className="bg-emerald-50 text-emerald-600 p-3 rounded-lg text-sm font-medium">
                  {success}
                </div>
              )}

              {/* Master Toggle */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                <div>
                  <h3 className="font-medium text-gray-900">Enable Agentic Commerce</h3>
                  <p className="text-sm text-gray-500">Allow AI to auto-checkout items you request</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {/* Dependent Settings */}
              <div className={`space-y-5 transition-opacity duration-300 ${enabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                
                {/* Threshold */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Auto-Pay Threshold Limit
                  </label>
                  <p className="text-xs text-gray-500 mb-2">Maximum cart value the AI is allowed to auto-pay. Amounts above this require manual approval.</p>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">₹</span>
                    <input
                      type="number"
                      min="1"
                      step="100"
                      value={threshold}
                      onChange={(e) => setThreshold(e.target.value)}
                      className="w-full pl-8 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                      placeholder="e.g. 5000"
                    />
                  </div>
                </div>

                {/* Card Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Authorized Payment Method
                  </label>
                  <p className="text-xs text-gray-500 mb-2">Select the card the AI should use for auto-payments.</p>
                  
                  {cards.length === 0 ? (
                    <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                      No saved cards found. Please add a card during your next manual checkout to use this feature.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {cards.map(card => (
                        <label 
                          key={card.id}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                            selectedCardId == card.id 
                              ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' 
                              : 'border-gray-200 hover:border-emerald-300 bg-white'
                          }`}
                        >
                          <input
                            type="radio"
                            name="ai_card"
                            className="text-emerald-600 focus:ring-emerald-500"
                            checked={selectedCardId == card.id}
                            onChange={() => setSelectedCardId(card.id)}
                          />
                          <CreditCard className={`w-5 h-5 ${selectedCardId == card.id ? 'text-emerald-600' : 'text-gray-400'}`} />
                          <div>
                            <p className={`text-sm font-medium ${selectedCardId == card.id ? 'text-emerald-900' : 'text-gray-900'}`}>
                              {card.card_name || card.provider}
                            </p>
                            <p className="text-xs text-gray-500">ending in {card.last_four}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* Actions */}
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || (enabled && !selectedCardId)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
