import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { addToCart as apiAddToCart } from '../services/api';
import {
  MessageSquare, X, Send, Bot, CheckCircle2, AlertCircle,
  ShoppingCart, CreditCard, Check, Search, Navigation, Square,
  Loader2, Package, ShieldCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ACTION_ICONS = {
  search: Search,
  cart: ShoppingCart,
  card: CreditCard,
  check: Check,
  navigate: Navigation,
  package: Package
};

// ─── Driving Overlay ───────────────────────────────────────────────

function AgentDrivingOverlay({ actions, currentStep, isActive, onStop }) {
  if (!isActive || !actions || actions.length === 0) return null;

  const allDone = currentStep >= actions.length;
  const progress = allDone ? 100 : ((currentStep + 1) / actions.length) * 100;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100]">
      {/* Top banner */}
      <div className={`${allDone ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600' : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600'} text-white py-2.5 px-4 shadow-lg`}>
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bot className="w-5 h-5 animate-bounce" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-400 rounded-full animate-ping" />
            </div>
            <div>
              <span className="font-semibold text-sm">
                {allDone ? 'Redirecting to Pine Labs...' : 'AI Agent is driving'}
              </span>
              {!allDone && (
                <span className="text-emerald-200 text-xs ml-2">Step {currentStep + 1} of {actions.length}</span>
              )}
            </div>
          </div>
          <button
            onClick={onStop}
            className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            Stop
          </button>
        </div>
        {/* Progress bar */}
        <div className="max-w-2xl mx-auto mt-2">
          <div className="h-1 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white/80 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Floating steps card */}
      <div className="flex justify-center mt-3 px-4">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-200 p-4 max-w-md w-full">
          <div className="space-y-2">
            {actions.map((action, idx) => {
              const Icon = ACTION_ICONS[action.icon] || Navigation;
              const isDone = idx < currentStep;
              const isCurrent = idx === currentStep && !allDone;
              const isPending = idx > currentStep;

              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 transition-all duration-500 ${
                    isPending ? 'opacity-30' : 'opacity-100'
                  }`}
                >
                  {isDone || allDone ? (
                    <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 text-emerald-600" />
                    </div>
                  ) : isCurrent ? (
                    <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-200">
                      <Loader2 className="w-4 h-4 text-white animate-spin" />
                    </div>
                  ) : (
                    <div className="w-7 h-7 rounded-full border-2 border-gray-200 flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5 text-gray-400" />
                    </div>
                  )}
                  <span className={`text-sm leading-tight ${
                    isCurrent
                      ? 'font-semibold text-gray-900'
                      : isDone || allDone
                        ? 'text-gray-400 line-through'
                        : 'text-gray-400'
                  }`}>
                    {action.label}
                  </span>
                </div>
              );
            })}

            {/* Redirecting state after all steps done */}
            {allDone && (
              <div className="flex items-center gap-3 mt-2 pt-2 border-t border-gray-100">
                <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center shrink-0 animate-pulse">
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                </div>
                <span className="text-sm font-semibold text-blue-700">
                  Opening Pine Labs payment gateway...
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Chat Widget ──────────────────────────────────────────────

export default function ChatAgentWidget() {
  const { user, isLoggedIn } = useAuth();
  const { fetchCart } = useCart();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      content: 'Hi! I\'m SmartPay Agent. Tell me what you want to buy and I\'ll navigate you through the entire purchase!\n\nTry: "I want chicken and greek yogurt"'
    }
  ]);
  const [loading, setLoading] = useState(false);

  // Driving state
  const [isDriving, setIsDriving] = useState(false);
  const [drivingActions, setDrivingActions] = useState([]);
  const [drivingStep, setDrivingStep] = useState(0);
  const [pendingReply, setPendingReply] = useState(null);
  const [missingItems, setMissingItems] = useState([]);

  const messagesEndRef = useRef(null);
  const timeoutsRef = useRef([]);
  const stoppedRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach(t => clearTimeout(t));
    };
  }, []);

  const stopDriving = useCallback(() => {
    stoppedRef.current = true;
    timeoutsRef.current.forEach(t => clearTimeout(t));
    timeoutsRef.current = [];
    setIsDriving(false);
    setDrivingActions([]);
    setDrivingStep(0);

    // Show the pending reply + stopped notice
    setMessages(prev => [...prev, {
      role: 'ai',
      content: 'Stopped! You can continue from here manually.',
      stopped: true
    }]);

    setPendingReply(null);
  }, []);

  const executeActions = useCallback((actions, reply) => {
    if (!actions || actions.length === 0) return;

    // Clear any existing timeouts
    timeoutsRef.current.forEach(t => clearTimeout(t));
    timeoutsRef.current = [];
    stoppedRef.current = false;

    setIsDriving(true);
    setDrivingActions(actions);
    setDrivingStep(0);
    setPendingReply(reply);

    // Minimize chat so user sees navigation
    setIsOpen(false);

    actions.forEach((action, idx) => {
      const timeout = setTimeout(async () => {
        if (stoppedRef.current) return;

        setDrivingStep(idx);

        if (action.type === 'NAVIGATE') {
          if (action.path === '/cart') {
            await fetchCart();
          }
          navigate(action.path);
        }

        if (action.type === 'ADD_TO_CART' && action.product_id) {
          try {
            await apiAddToCart(action.product_id, 1, user?.id || 1);
            await fetchCart();
          } catch (err) {
            console.error('Failed to add to cart:', err);
          }
        }

        // Last action — check if this is an auto-pay flow
        if (idx === actions.length - 1) {
          const isAutoPayFlow = actions.some(a => a.path?.includes('auto=1'));

          if (isAutoPayFlow) {
            // Keep overlay alive — Pine Labs redirect (window.location.href) will unmount everything.
            // Just mark the last step as done after a moment.
            const markDone = setTimeout(() => {
              if (stoppedRef.current) return;
              setDrivingStep(actions.length); // all steps "done"
            }, 2000);
            timeoutsRef.current.push(markDone);
          } else {
            // Non-auto-pay: end driving after a brief pause
            const endTimeout = setTimeout(() => {
              if (stoppedRef.current) return;
              setIsDriving(false);
              setDrivingActions([]);
              setDrivingStep(0);

              if (reply) {
                setMessages(prev => [...prev, {
                  role: 'ai',
                  content: reply,
                  completed: true
                }]);
                setPendingReply(null);
              }
            }, 1500);
            timeoutsRef.current.push(endTimeout);
          }
        }
      }, action.delay_ms);

      timeoutsRef.current.push(timeout);
    });
  }, [navigate, fetchCart, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || !isLoggedIn) return;

    const userMsg = message.trim();
    setMessage('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/agent/chat`,
        { user_id: user.id, message: userMsg }
      );

      const { reply, added_items, actions, not_found } = response.data;

      if (not_found && not_found.length > 0) {
        setMissingItems(not_found);
      }

      if (actions && actions.length > 0) {
        // Show a brief "starting" message with found info
        let startMsg = `Found ${added_items?.length || 0} item${added_items?.length !== 1 ? 's' : ''}! Watch me work...`;
        setMessages(prev => [...prev, {
          role: 'ai',
          content: startMsg,
          driving: true
        }]);

        // Start actions after a small delay so user reads the message
        setTimeout(() => {
          executeActions(actions, reply);
        }, 600);
      } else {
        // No actions — just show reply normally
        setMessages(prev => [...prev, {
          role: 'ai',
          content: reply,
          hasAddedItems: added_items?.length > 0
        }]);

        if (added_items?.length > 0) {
          fetchCart();
        }
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'ai',
        content: 'Sorry, I ran into an error processing your request. Please try again.',
        error: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  if (!isLoggedIn) return null;

  return (
    <>
      {/* AI Driving Overlay */}
      <AgentDrivingOverlay
        actions={drivingActions}
        currentStep={drivingStep}
        isActive={isDriving}
        onStop={stopDriving}
      />

      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl transition-all duration-300 z-40 cursor-pointer ${
          isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
        } ${isDriving
          ? 'bg-gradient-to-r from-emerald-500 to-teal-500 animate-pulse'
          : 'bg-emerald-600 hover:bg-emerald-700'
        } text-white`}
      >
        {isDriving ? (
          <Bot className="w-6 h-6 animate-bounce" />
        ) : (
          <MessageSquare className="w-6 h-6" />
        )}
      </button>

      {/* Chat Window */}
      <div
        className={`fixed bottom-6 right-6 w-[380px] h-[550px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col transition-all duration-300 origin-bottom-right z-50 overflow-hidden ${
          isOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-xl">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold leading-tight flex items-center gap-1.5">
                SmartPay Agent
                <div className="flex items-center gap-1 bg-white/20 px-1.5 py-0.5 rounded text-[10px] font-medium border border-white/20" title="AI Guardrails Active">
                  <ShieldCheck className="w-3 h-3" /> Monitored
                </div>
              </h3>
              <p className="text-emerald-100 text-xs">
                {isDriving ? 'Navigating for you...' : 'AI Shopping Assistant'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1.5 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Missing Items Popup */}
        {missingItems.length > 0 && (
          <div className="absolute top-20 left-4 right-4 bg-white/95 backdrop-blur-md border border-amber-200 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] rounded-xl p-3 z-50 flex items-start gap-3 transform animate-in slide-in-from-top-4 fade-in duration-300">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-bold text-gray-900 mb-1">Products Not Found</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                SmartPay couldn't find the following items in our catalog:
              </p>
              <ul className="list-disc pl-4 mt-1 text-xs font-medium text-amber-700">
                {missingItems.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
            <button onClick={() => setMissingItems([])} className="text-gray-400 hover:text-gray-600 p-1 bg-gray-100 rounded-md cursor-pointer transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white rounded-br-sm'
                    : msg.error
                      ? 'bg-red-50 text-red-700 border border-red-100 rounded-bl-sm'
                      : msg.stopped
                        ? 'bg-amber-50 text-amber-800 border border-amber-100 rounded-bl-sm'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm'
                }`}
              >
                {msg.role === 'ai' && !msg.error && (
                  <div className={`flex items-center gap-1.5 mb-1.5 text-xs font-semibold ${
                    msg.stopped ? 'text-amber-600' : 'text-emerald-600'
                  }`}>
                    <Bot className="w-3.5 h-3.5" />
                    {msg.stopped ? 'Agent (Stopped)' : 'Agent'}
                  </div>
                )}

                <p className="leading-relaxed whitespace-pre-line">{msg.content}</p>

                {/* Driving indicator */}
                {msg.driving && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-emerald-600">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Navigating through the app...</span>
                  </div>
                )}

                {/* Completed indicator */}
                {msg.completed && (
                  <div className="mt-2 bg-emerald-50 border border-emerald-100 rounded-lg p-2 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-xs text-emerald-700 font-medium">All steps completed!</span>
                  </div>
                )}

                {/* Manual action required */}
                {msg.hasAddedItems && !msg.driving && !msg.completed && (
                  <div className="mt-3 bg-amber-50 border border-amber-100 rounded-lg p-2.5 flex gap-2 items-start">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-amber-900 font-medium text-xs mb-1.5">Added to cart</p>
                      <button
                        onClick={() => { setIsOpen(false); navigate('/cart'); }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white w-full py-1.5 rounded transition-colors text-xs font-medium cursor-pointer"
                      >
                        View Cart
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm p-3 shadow-sm">
                <div className="flex items-center gap-2 text-xs text-emerald-600 font-semibold mb-2">
                  <Bot className="w-3.5 h-3.5" /> Searching products...
                </div>
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-gray-100 shrink-0">
          <div className="relative">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isDriving ? 'AI is navigating...' : 'Try: "buy chicken and yogurt"'}
              disabled={loading || isDriving}
              className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!message.trim() || loading || isDriving}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 disabled:opacity-50 disabled:hover:bg-emerald-600 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
