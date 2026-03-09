"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Heart } from "lucide-react";
import { useState, useEffect } from "react";
import { useCartStore } from "@/store/cart";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  onTrack?: (type: string, productId: number) => void;
}

export default function ProductCard({ product, onTrack }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const setOpen = useCartStore((s) => s.setOpen);
  const [wishlisted, setWishlisted] = useState(false);

  useEffect(() => {
    const wishlist = JSON.parse(localStorage.getItem("artisean-wishlist") || "[]");
    setWishlisted(wishlist.includes(product.id));
  }, [product.id]);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) return;
    addItem(product);
    setOpen(true);
    onTrack?.("add_to_cart", product.id);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const wishlist = JSON.parse(localStorage.getItem("artisean-wishlist") || "[]");
    if (wishlisted) {
      const newList = wishlist.filter((id: number) => id !== product.id);
      localStorage.setItem("artisean-wishlist", JSON.stringify(newList));
    } else {
      wishlist.push(product.id);
      localStorage.setItem("artisean-wishlist", JSON.stringify(wishlist));
    }
    setWishlisted(!wishlisted);
  };

  const outOfStock = product.stock <= 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      onClick={() => onTrack?.("product_click", product.id)}
      className="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm
        hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        <Image
          src={product.images[0] || "/placeholder.jpg"}
          alt={product.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />
        <div className="absolute top-3 left-3">
          <span className="bg-white/90 backdrop-blur-sm text-[10px] font-semibold uppercase tracking-wider text-copper px-2.5 py-1 rounded-full">
            {product.category}
          </span>
        </div>

        {/* Wishlist button */}
        <button
          onClick={handleWishlist}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
            wishlisted
              ? "bg-red-50 text-red-500"
              : "bg-white/80 backdrop-blur-sm text-gray-400 opacity-0 group-hover:opacity-100"
          }`}
        >
          <Heart size={14} fill={wishlisted ? "currentColor" : "none"} />
        </button>

        {outOfStock && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <span className="bg-white text-red-600 font-bold text-[10px] px-3 py-1 rounded-full uppercase">
              Esgotado
            </span>
          </div>
        )}

        {!outOfStock && product.stock <= 5 && (
          <div className="absolute bottom-3 left-3">
            <span className="bg-orange-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
              Últimas {product.stock}!
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col flex-1">
        <h3
          className="text-sm font-semibold text-gray-800 mb-1 line-clamp-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {product.name}
        </h3>

        <p className="text-lg font-bold text-copper mt-auto mb-3">
          {formatPrice(product.price)}
        </p>

        <button
          onClick={handleAddToCart}
          disabled={outOfStock}
          className="w-full flex items-center justify-center gap-2 bg-linear-to-r from-wine to-copper text-white
            py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider
            hover:from-copper hover:to-wine transition-all duration-300 shadow-md hover:shadow-lg
            disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShoppingBag size={14} />
          {outOfStock ? "Esgotado" : "Comprar"}
        </button>
      </div>
    </Link>
  );
}
