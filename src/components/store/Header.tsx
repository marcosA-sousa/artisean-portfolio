"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, Menu, X, Search } from "lucide-react";
import { useCartStore } from "@/store/cart";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const count = useCartStore((s) => s.getCount());
  const setCartOpen = useCartStore((s) => s.setOpen);

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-white/90 backdrop-blur-md border-b border-copper/10 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/assets/logo-header.png"
            alt="Artisean"
            width={80}
            height={70}
            className="object-contain"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          <Link href="/" className="text-sm font-medium text-gray-600 hover:text-copper transition-colors tracking-wide uppercase">
            Início
          </Link>
          <Link href="/#produtos" className="text-sm font-medium text-gray-600 hover:text-copper transition-colors tracking-wide uppercase">
            Produtos
          </Link>
          <Link href="/#contato" className="text-sm font-medium text-gray-600 hover:text-copper transition-colors tracking-wide uppercase">
            Contato
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCartOpen(true)}
            className="relative p-2 rounded-full hover:bg-copper/10 transition-colors"
            aria-label="Carrinho"
          >
            <ShoppingBag size={22} className="text-gray-700" />
            {count > 0 && (
              <span className="absolute -top-1 -right-1 bg-wine text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {count}
              </span>
            )}
          </button>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-copper/10 transition-colors"
            aria-label="Menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={() => setMenuOpen(false)} />
          <nav className="fixed top-16 right-0 w-64 bg-white shadow-xl z-50 md:hidden animate-slide-in-right rounded-bl-2xl">
            <div className="flex flex-col p-6 gap-4">
              <Link href="/" onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-copper py-2 border-b border-gray-100 uppercase tracking-wide">
                Início
              </Link>
              <Link href="/#produtos" onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-copper py-2 border-b border-gray-100 uppercase tracking-wide">
                Produtos
              </Link>
              <Link href="/#contato" onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-copper py-2 uppercase tracking-wide">
                Contato
              </Link>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
