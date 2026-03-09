"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { formatPrice } from "@/lib/utils";

interface CartToastProps {
  product: { name: string; price: number; images: string[] } | null;
  onClose: () => void;
}

export default function CartToast({ product, onClose }: CartToastProps) {
  const [visible, setVisible] = useState(false);
  const setCartOpen = useCartStore((s) => s.setOpen);

  useEffect(() => {
    if (!product) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, 3500);
    return () => clearTimeout(timer);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className={`fixed top-20 right-4 z-[65] max-w-sm w-full transition-all duration-300 ${
        visible
          ? "translate-x-0 opacity-100"
          : "translate-x-full opacity-0"
      }`}
    >
      <div className="bg-white rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] border border-gray-100 p-4 flex gap-3">
        <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-gray-50">
          {product.images[0] && (
            <Image src={product.images[0]} alt="" fill className="object-cover" sizes="56px" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center">
              <Check size={10} className="text-white" strokeWidth={3} />
            </span>
            <span className="text-xs font-semibold text-emerald-600">Adicionado!</span>
          </div>
          <p className="text-sm font-medium text-gray-800 truncate">{product.name}</p>
          <p className="text-xs text-wine-deep font-bold">{formatPrice(product.price)}</p>
        </div>
        <button
          onClick={() => {
            setVisible(false);
            setTimeout(() => {
              onClose();
              setCartOpen(true);
            }, 150);
          }}
          className="self-center flex items-center gap-1.5 px-3 py-2 bg-wine-deep text-white text-[11px] font-semibold rounded-lg hover:bg-wine transition-colors whitespace-nowrap"
        >
          <ShoppingBag size={12} />
          Ver Sacola
        </button>
      </div>
    </div>
  );
}
