import React, { createContext, useContext, useState, ReactNode } from "react";

export type CartItem = {
  product_id: string;
  business_id: string;
  business_name: string;
  business_whatsapp: string;
  name: string;
  price: number;
  quantity: number;
  image?: string | null;
};

type CartCtx = {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (product_id: string) => void;
  updateQty: (product_id: string, qty: number) => void;
  clear: () => void;
  clearBusiness: (business_id: string) => void;
  total: number;
  countByBusiness: Record<string, number>;
};

const CartContext = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  function add(item: CartItem) {
    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === item.product_id);
      if (existing) {
        return prev.map((i) =>
          i.product_id === item.product_id ? { ...i, quantity: i.quantity + item.quantity } : i
        );
      }
      return [...prev, item];
    });
  }

  function remove(product_id: string) {
    setItems((prev) => prev.filter((i) => i.product_id !== product_id));
  }

  function updateQty(product_id: string, qty: number) {
    if (qty <= 0) return remove(product_id);
    setItems((prev) => prev.map((i) => (i.product_id === product_id ? { ...i, quantity: qty } : i)));
  }

  function clear() {
    setItems([]);
  }

  function clearBusiness(business_id: string) {
    setItems((prev) => prev.filter((i) => i.business_id !== business_id));
  }

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const countByBusiness = items.reduce<Record<string, number>>((acc, i) => {
    acc[i.business_id] = (acc[i.business_id] || 0) + i.quantity;
    return acc;
  }, {});

  return (
    <CartContext.Provider value={{ items, add, remove, updateQty, clear, clearBusiness, total, countByBusiness }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
