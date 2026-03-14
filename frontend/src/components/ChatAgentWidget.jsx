import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { MessageSquare, X, Send, Bot, CheckCircle2, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ChatAgentWidget() {
  const { user, isLoggedIn } = useAuth();
  const { fetchCart } = useCart();
  const navigate = useNavigate();
  
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { role: 'ai', content: 'Hi! I am SmartPay Agent. Tell me what you want to buy (e.g., "I need protein powder and greek yogurt under ₹5k").' }
  ]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || !isLoggedIn) return;

    const userMsg = message.trim();
    setMessage('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/agent/chat`, {
        user_id: user.id,
        message: userMsg
      });

      const { reply, auto_paid, added_items } = response.data;
      
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: reply, 
        autoPaid: auto_paid,
        hasAddedItems: added_items?.length > 0 
      }]);

      // Refresh cart to show added items
      if (added_items?.length > 0) {
        fetchCart();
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
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl transition-all duration-300 z-40 ${
          isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100 bg-emerald-600 hover:bg-emerald-700 text-white'
        }`}
      >
        <MessageSquare className="w-6 h-6" />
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
              <h3 className="font-semibold leading-tight">SmartPay Agent</h3>
              <p className="text-emerald-100 text-xs">AI Shopping Assistant</p>
            </div>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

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
                      : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm'
                }`}
              >
                {msg.role === 'ai' && !msg.error && (
                  <div className="flex items-center gap-1.5 mb-1.5 text-xs font-semibold text-emerald-600">
                    <Bot className="w-3.5 h-3.5" /> Agent
                  </div>
                )}
                
                <p className="leading-relaxed">{msg.content}</p>
                
                {/* Auto Pay Status Widget */}
                {msg.autoPaid === true && (
                  <div className="mt-3 bg-emerald-50 border border-emerald-100 rounded-lg p-2.5 flex gap-2 items-start">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-emerald-900 font-medium text-xs mb-0.5">Payment Processed</p>
                      <button 
                        onClick={() => { setIsOpen(false); navigate('/orders'); }}
                        className="text-emerald-700 hover:text-emerald-800 text-xs underline font-medium"
                      >
                        View Order Details
                      </button>
                    </div>
                  </div>
                )}

                {/* Manual Checkout Required Widget */}
                {msg.hasAddedItems && msg.autoPaid === false && (
                  <div className="mt-3 bg-amber-50 border border-amber-100 rounded-lg p-2.5 flex gap-2 items-start">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-amber-900 font-medium text-xs mb-1.5">Action Required</p>
                      <button 
                        onClick={() => { setIsOpen(false); navigate('/cart'); }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white w-full py-1.5 rounded transition-colors text-xs font-medium"
                      >
                        Proceed to Checkout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm p-3 shadow-sm flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-gray-100 shrink-0">
          <div className="relative">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask me to buy something..."
              disabled={loading}
              className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all disabled:opacity-50"
            />
            <button 
              type="submit"
              disabled={!message.trim() || loading}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 disabled:opacity-50 disabled:hover:bg-emerald-600 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
