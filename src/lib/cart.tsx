import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CartContext, type CartContextValue, type CartItem } from "@/lib/cart-context";
const KEY = "jibens-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch (error) {
      console.error("Could not restore the saved cart:", error);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Could not save the cart:", error);
    }
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      add: (item) =>
        setItems((previous) => {
          const found = previous.find((current) => current.id === item.id);
          if (found) {
            return previous.map((current) =>
              current.id === item.id
                ? { ...current, quantity: Math.min(20, current.quantity + 1) }
                : current,
            );
          }
          return [...previous, { ...item, quantity: 1 }];
        }),
      remove: (id) => setItems((previous) => previous.filter((item) => item.id !== id)),
      setQty: (id, quantity) =>
        setItems((previous) =>
          quantity <= 0
            ? previous.filter((item) => item.id !== id)
            : previous.map((item) =>
                item.id === id ? { ...item, quantity: Math.min(20, quantity) } : item,
              ),
        ),
      clear: () => setItems([]),
      total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      count: items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    [items],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
