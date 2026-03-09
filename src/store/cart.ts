"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product } from "@/types";

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  discount: number;
  coupon: string | null;
  addItem: (product: Product) => void;
  removeItem: (id: number) => void;
  updateQty: (id: number, delta: number) => void;
  clearCart: () => void;
  setOpen: (open: boolean) => void;
  setDiscount: (discount: number, coupon: string) => void;
  getTotal: () => number;
  getCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      discount: 0,
      coupon: null,

      addItem: (product) => {
        const items = get().items;
        const existing = items.find((i) => i.id === product.id);
        if (existing) {
          set({
            items: items.map((i) =>
              i.id === product.id ? { ...i, qty: i.qty + 1 } : i
            ),
          });
        } else {
          set({ items: [...items, { ...product, qty: 1 }] });
        }
      },

      removeItem: (id) => {
        set({ items: get().items.filter((i) => i.id !== id) });
      },

      updateQty: (id, delta) => {
        set({
          items: get()
            .items.map((i) =>
              i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i
            )
            .filter((i) => i.qty > 0),
        });
      },

      clearCart: () => set({ items: [], discount: 0, coupon: null }),

      setOpen: (open) => set({ isOpen: open }),

      setDiscount: (discount, coupon) => set({ discount, coupon }),

      getTotal: () => {
        const { items, discount } = get();
        const subtotal = items.reduce((acc, i) => acc + i.price * i.qty, 0);
        return Math.max(0, subtotal - discount);
      },

      getCount: () => get().items.reduce((acc, i) => acc + i.qty, 0),
    }),
    { name: "artisean-cart" }
  )
);
