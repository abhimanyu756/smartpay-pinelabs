import { createContext, useContext, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import * as api from '../services/api';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id || 1;

  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getCart(userId);
      setCartItems(data.items);
      setCartTotal(data.total);
      setCartCount(data.count);
    } catch (err) {
      console.error('Failed to fetch cart:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const addToCart = useCallback(async (productId) => {
    try {
      await api.addToCart(productId, 1, userId);
      await fetchCart();
    } catch (err) {
      console.error('Failed to add to cart:', err);
    }
  }, [fetchCart, userId]);

  const removeFromCart = useCallback(async (productId) => {
    try {
      await api.removeFromCart(productId, userId);
      await fetchCart();
    } catch (err) {
      console.error('Failed to remove from cart:', err);
    }
  }, [fetchCart, userId]);

  const updateQuantity = useCallback(async (productId, quantity) => {
    try {
      await api.updateCartItem(productId, quantity, userId);
      await fetchCart();
    } catch (err) {
      console.error('Failed to update cart:', err);
    }
  }, [fetchCart, userId]);

  const clearCartItems = useCallback(async () => {
    try {
      await api.clearCart(userId);
      setCartItems([]);
      setCartTotal(0);
      setCartCount(0);
    } catch (err) {
      console.error('Failed to clear cart:', err);
    }
  }, [userId]);

  return (
    <CartContext.Provider value={{
      cartItems, cartTotal, cartCount, loading,
      fetchCart, addToCart, removeFromCart, updateQuantity, clearCartItems
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
