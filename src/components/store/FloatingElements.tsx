"use client";

import Link from "next/link";
import { Home, Search, ShoppingBag, User } from "lucide-react";
import { useCartStore } from "@/store/cart";

export default function WhatsAppFloat() {
  const handleClick = async () => {
    try {
      await fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "whatsapp_click" }),
      });
    } catch {}
  };

  return (
    <a
      href="https://wa.me/5585981407096"
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className="fixed bottom-6 right-6 w-14 h-14 bg-whatsapp rounded-full flex items-center justify-center
        text-white shadow-lg z-50 hover:scale-110 transition-transform duration-300 animate-pulse-ring"
      aria-label="WhatsApp"
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
        <path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.5.5 0 00.61.61l4.458-1.495A11.952 11.952 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.237 0-4.308-.744-5.967-1.998l-.416-.313-3.102 1.04 1.04-3.102-.313-.416A9.935 9.935 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
      </svg>
    </a>
  );
}

export function BottomNav() {
  const setCartOpen = useCartStore((s) => s.setOpen);
  const count = useCartStore((s) => s.getCount());

  return (
    <nav className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 z-50 md:hidden safe-area-bottom">
      <div className="flex items-center justify-around py-2">
        <Link href="/" className="flex flex-col items-center gap-0.5 py-1 px-3 text-gray-500 hover:text-copper transition-colors">
          <Home size={20} />
          <span className="text-[10px] font-medium">Início</span>
        </Link>
        <Link href="/#produtos" className="flex flex-col items-center gap-0.5 py-1 px-3 text-gray-500 hover:text-copper transition-colors">
          <Search size={20} />
          <span className="text-[10px] font-medium">Buscar</span>
        </Link>
        <button
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center gap-0.5 py-1 px-3 text-gray-500 hover:text-copper transition-colors"
        >
          <ShoppingBag size={20} />
          {count > 0 && (
            <span className="absolute -top-0.5 right-1 bg-wine text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {count}
            </span>
          )}
          <span className="text-[10px] font-medium">Carrinho</span>
        </button>
        <Link href="/#contato" className="flex flex-col items-center gap-0.5 py-1 px-3 text-gray-500 hover:text-copper transition-colors">
          <User size={20} />
          <span className="text-[10px] font-medium">Contato</span>
        </Link>
      </div>
    </nav>
  );
}
