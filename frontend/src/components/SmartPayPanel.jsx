import { useState, useEffect, useRef } from 'react';
import { analyzePayment } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import {
  Zap, CreditCard, Smartphone, Wallet, TrendingDown,
  ChevronDown, ChevronUp, Sparkles, BadgeCheck, Lightbulb, Loader2
} from 'lucide-react';

const typeIcons = {
  credit_card: CreditCard,
  debit_card: CreditCard,
  upi: Smartphone,
  wallet: Wallet,
  bnpl: Wallet
};

const bankColors = {
  HDFC: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', accent: '#1a3c7a' },
  ICICI: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', accent: '#f37920' },
  SBI: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', accent: '#22409a' },
  Axis: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', accent: '#97144d' },
  Paytm: { bg: 'bg-sky-50', border: 'border-sky-200', text: 'text-sky-700', accent: '#00baf2' },
  GPay: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', accent: '#4285f4' },
  Simpl: { bg: 'bg-violet-50', border: 'border-violet-200', text: 'text-violet-700', accent: '#7c3aed' }
};

function getColors(provider) {
  return bankColors[provider] || { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700', accent: '#6b7280' };
}

export default function SmartPayPanel({ cartItems, cartTotal, onPaymentSelect, autoPay = false }) {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [analyzingStep, setAnalyzingStep] = useState(0);
  const autoPayFired = useRef(false);

  const analyzeSteps = [
    'Fetching your payment methods...',
    'Scanning live offers & cashbacks...',
    'Calculating reward points...',
    'Comparing all options...',
    'Generating recommendation...'
  ];

  useEffect(() => {
    if (!cartItems || cartItems.length === 0) return;

    // Animate loading steps
    const interval = setInterval(() => {
      setAnalyzingStep(prev => (prev < analyzeSteps.length - 1 ? prev + 1 : prev));
    }, 600);

    const primaryItem = cartItems[0];
    analyzePayment({
      user_id: 1,
      cart_total: cartTotal,
      merchant_name: primaryItem.merchant_name,
      category: primaryItem.category,
      items: cartItems.map(i => ({ name: i.name, price: i.price }))
    })
      .then(data => {
        setAnalysis(data);
        setSelectedMethod(data.recommendation.payment_method);
      })
      .catch(err => {
        console.error('Analysis failed:', err);
        setError('Failed to analyze payment options. Please try again.');
      })
      .finally(() => {
        clearInterval(interval);
        setLoading(false);
      });

    return () => clearInterval(interval);
  }, [cartItems, cartTotal]);

  // Auto-pay: once analysis is ready and autoPay flag is set, auto-click the best option.
  // Uses a ref (not state) to avoid re-render → cleanup → timer-cleared loop.
  useEffect(() => {
    if (autoPay && analysis && !autoPayFired.current && !loading) {
      autoPayFired.current = true;
      setTimeout(() => {
        onPaymentSelect(analysis.recommendation);
      }, 3000);
    }
  }, [autoPay, analysis, loading]); // intentionally omit onPaymentSelect to avoid re-trigger

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-emerald-100 p-2 rounded-lg animate-pulse">
            <Zap className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">SmartPay Agent</h3>
            <p className="text-sm text-gray-500">Analyzing your payment options...</p>
          </div>
        </div>
        <div className="space-y-3">
          {analyzeSteps.map((step, i) => (
            <div key={i} className={`flex items-center gap-3 transition-all duration-300 ${
              i <= analyzingStep ? 'opacity-100' : 'opacity-30'
            }`}>
              {i < analyzingStep ? (
                <BadgeCheck className="w-5 h-5 text-emerald-500 shrink-0" />
              ) : i === analyzingStep ? (
                <Loader2 className="w-5 h-5 text-emerald-500 animate-spin shrink-0" />
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-gray-300 shrink-0" />
              )}
              <span className="text-sm text-gray-700">{step}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 rounded-xl border border-red-200 p-6 text-center">
        <p className="text-red-600 font-medium">{error}</p>
      </div>
    );
  }

  const best = analysis.recommendation;
  const others = analysis.all_options.slice(1);
  const colors = getColors(best.payment_method.provider);

  return (
    <div className="space-y-4">
      {/* Agent Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="bg-emerald-100 p-2 rounded-lg">
          <Zap className="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h3 className="font-bold text-gray-900">SmartPay Agent Recommendation</h3>
          <p className="text-sm text-gray-500">
            Analyzed {analysis.summary.total_methods_analyzed} payment methods in real-time
          </p>
        </div>
      </div>

      {/* Best Recommendation Card */}
      <div className={`${colors.bg} ${colors.border} border-2 rounded-xl p-5 relative overflow-hidden`}>
        <div className="absolute top-0 right-0 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
          BEST OPTION
        </div>

        <div className="flex items-start gap-4 mb-4 mt-2">
          {(() => {
            const Icon = typeIcons[best.payment_method.type] || CreditCard;
            return (
              <div className={`p-3 rounded-xl ${colors.bg} border ${colors.border}`}>
                <Icon className={`w-6 h-6 ${colors.text}`} />
              </div>
            );
          })()}
          <div className="flex-1">
            <h4 className="font-bold text-gray-900 text-lg">
              {best.payment_method.provider} {best.payment_method.card_name}
            </h4>
            <p className="text-sm text-gray-500">
              {best.payment_method.type === 'credit_card' ? 'Credit Card' :
               best.payment_method.type === 'debit_card' ? 'Debit Card' :
               best.payment_method.type === 'upi' ? 'UPI' :
               best.payment_method.type === 'bnpl' ? 'Buy Now Pay Later' : 'Wallet'}
              {best.payment_method.last_four && ` ending ${best.payment_method.last_four}`}
            </p>
          </div>
        </div>

        {/* Savings Breakdown */}
        <div className="bg-white/80 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-600">You Save</span>
            <span className="text-2xl font-bold text-emerald-600">
              {best.savings.total_savings.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
            </span>
          </div>
          <div className="space-y-2">
            {best.savings.cashback > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Cashback</span>
                <span className="text-gray-900 font-medium">
                  {best.savings.cashback.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            )}
            {best.savings.reward_points_value > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Reward Points Value</span>
                <span className="text-gray-900 font-medium">
                  {best.savings.reward_points_value.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            )}
            {best.savings.emi_savings > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">EMI Interest Saved</span>
                <span className="text-gray-900 font-medium">
                  {best.savings.emi_savings.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            )}
            <div className="border-t pt-2 flex justify-between">
              <span className="text-gray-600 font-medium">Effective Price</span>
              <div className="text-right">
                <span className="text-gray-400 line-through text-sm mr-2">
                  {cartTotal.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                </span>
                <span className="text-gray-900 font-bold">
                  {best.savings.effective_price.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* AI Explanation */}
        {best.ai && (
          <div className="bg-white/60 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-gray-700">AI Insight</span>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{best.ai.explanation}</p>
            {best.ai.tip && (
              <div className="mt-3 flex items-start gap-2 bg-amber-50 p-2 rounded-lg">
                <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-700">{best.ai.tip}</p>
              </div>
            )}
          </div>
        )}

        {/* Savings Comparison Chart */}
        <div className="bg-white/90 rounded-lg p-4 mb-6">
          <h4 className="text-sm font-semibold text-gray-700 mb-4">Savings Comparison</h4>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[...analysis.all_options].sort((a, b) => b.savings.total_savings - a.savings.total_savings).map(opt => ({
                  name: opt.payment_method.provider,
                  savings: opt.savings.total_savings,
                  isBest: opt.payment_method.id === best.payment_method.id
                }))}
                margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
              >
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6b7280' }} tickFormatter={(value) => `₹${value}`} />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value) => [`₹${value}`, 'Savings']}
                  labelStyle={{ color: '#374151', fontWeight: 600, marginBottom: '4px' }}
                />
                <Bar dataKey="savings" radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {[...analysis.all_options].sort((a, b) => b.savings.total_savings - a.savings.total_savings).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#e5e7eb'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pay Button */}
        <button
          onClick={() => onPaymentSelect(best)}
          className="w-full bg-emerald-600 text-white py-3.5 rounded-lg font-semibold text-base hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-200"
        >
          Pay with {best.payment_method.provider} {best.payment_method.card_name}
          <TrendingDown className="w-5 h-5" />
        </button>
      </div>

      {/* Other Options */}
      {others.length > 0 && (
        <div>
          <button
            onClick={() => setShowAll(!showAll)}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-3 cursor-pointer"
          >
            {showAll ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {showAll ? 'Hide' : 'Show'} {others.length} other options
          </button>

          {showAll && (
            <div className="space-y-2">
              {others.map((option, index) => {
                const optColors = getColors(option.payment_method.provider);
                const Icon = typeIcons[option.payment_method.type] || CreditCard;
                const savingsDiff = (best.savings.total_savings - option.savings.total_savings).toFixed(0);

                return (
                  <div
                    key={option.payment_method.id}
                    onClick={() => {
                      setSelectedMethod(option.payment_method);
                      onPaymentSelect(option);
                    }}
                    className={`bg-white rounded-lg border border-gray-200 p-4 flex items-center gap-3 cursor-pointer hover:border-emerald-300 transition-all ${
                      selectedMethod?.id === option.payment_method.id ? 'border-emerald-500 ring-1 ring-emerald-200' : ''
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${optColors.bg}`}>
                      <Icon className={`w-5 h-5 ${optColors.text}`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">
                        {option.payment_method.provider} {option.payment_method.card_name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {option.payment_method.last_four ? `**** ${option.payment_method.last_four}` : option.payment_method.type.toUpperCase()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-600">
                        Save {option.savings.total_savings.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                      </p>
                      {savingsDiff > 0 && (
                        <p className="text-xs text-red-400">
                          ₹{savingsDiff} less than best
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
