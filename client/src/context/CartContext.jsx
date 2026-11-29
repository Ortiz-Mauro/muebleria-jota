import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CART_KEY = 'cart';
const CartContext = createContext(null);

function clampQuantity(quantity, stock) {
  const normalized = Math.max(1, Math.floor(quantity));
  if (typeof stock === 'number' && stock > 0) {
    return Math.min(normalized, Math.floor(stock));
  }
  return normalized;
}

function readCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(savedCart)
      ? savedCart
          .filter((item) => item && item._id)
          .map((item) => ({
            ...item,
            cantidad: clampQuantity(Number(item.cantidad) || 1, item.stock),
          }))
      : [];
  } catch {
    localStorage.removeItem(CART_KEY);
    return [];
  }
}

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addToCart = useCallback((product) => {
    if (!product?._id) return;
    if (typeof product.stock === 'number' && product.stock <= 0) return;

    setItems((currentItems) => {
      const existing = currentItems.find((item) => item._id === product._id);
      if (existing) {
        const stock = product.stock ?? existing.stock;
        const nextQuantity = clampQuantity(existing.cantidad + 1, stock);
        if (nextQuantity === existing.cantidad) return currentItems;
        return currentItems.map((item) =>
          item._id === product._id
            ? { ...item, stock, cantidad: nextQuantity }
            : item
        );
      }
      return [
        ...currentItems,
        { ...product, cantidad: clampQuantity(1, product.stock) },
      ];
    });
  }, []);

  const removeFromCart = useCallback((productOrId) => {
    const id =
      typeof productOrId === 'string' ? productOrId : productOrId?._id;
    setItems((currentItems) => currentItems.filter((item) => item._id !== id));
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    const nextQuantity = Math.floor(Number(quantity));
    if (!Number.isFinite(nextQuantity) || nextQuantity < 1) {
      setItems((currentItems) =>
        currentItems.filter((item) => item._id !== productId)
      );
      return;
    }

    setItems((currentItems) =>
      currentItems.map((item) =>
        item._id === productId
          ? { ...item, cantidad: clampQuantity(nextQuantity, item.stock) }
          : item
      )
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const totalItems = items.reduce((total, item) => total + item.cantidad, 0);
  const totalPrice = items.reduce(
    (total, item) => total + Number(item.precio || 0) * item.cantidad,
    0
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      totalPrice,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }),
    [items, totalItems, totalPrice, addToCart, removeFromCart, updateQuantity, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart debe utilizarse dentro de un CartProvider');
  }
  return context;
};