"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Heart, Check } from "lucide-react";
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
  const [wishlisted, setWishlisted] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const wishlist = JSON.parse(localStorage.getItem("artisean-wishlist") || "[]");
    setWishlisted(wishlist.includes(product.id));
  }, [product.id]);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) return;
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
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
      className="group bg-surface rounded-2xl overflow-hidden max-w-[300px] w-full mx-auto
        shadow-[0_2px_8px_rgba(59,15,15,0.06)] hover:shadow-[0_12px_40px_rgba(59,15,15,0.12)]
        hover:-translate-y-1.5 transition-all duration-500 cursor-pointer flex flex-col"
    >
      {/* Image */}
      <div className="relative aspect-4/5 overflow-hidden bg-gray-50">
        <Image
          src={product.images[0] || "/placeholder.jpg"}
          alt={product.name}
          fill
          className="object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />

        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-linear-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        <div className="absolute top-3 left-3">
          <span className="bg-wine-deep/90 backdrop-blur-sm text-[10px] font-semibold uppercase tracking-wider text-white px-2.5 py-1 rounded-full shadow-sm">
            {product.category}
          </span>
        </div>

        {/* Wishlist button */}
        <button
          onClick={handleWishlist}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm ${
            wishlisted
              ? "bg-red-50 text-red-500 scale-100"
              : "bg-white/90 backdrop-blur-sm text-gray-400 opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100"
          }`}
        >
          <Heart size={14} fill={wishlisted ? "currentColor" : "none"} />
        </button>

        {outOfStock && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-white text-red-600 font-bold text-[10px] px-3 py-1 rounded-full uppercase shadow-sm">
              Esgotado
            </span>
          </div>
        )}

        {!outOfStock && product.stock <= 5 && (
          <div className="absolute bottom-3 left-3">
            <span className="bg-orange-500 text-white text-[9px] font-bold px-2.5 py-1 rounded-full shadow-sm">
              Últimas {product.stock}!
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col flex-1">
        <h3
          className="text-sm font-semibold text-gray-800 mb-1.5 line-clamp-2 leading-snug"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {product.name}
        </h3>

        <div className="mt-auto mb-3">
          <p className="text-lg font-bold text-wine-deep">
            {formatPrice(product.price)}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">pagamento via PIX</p>
        </div>

        <button
          onClick={handleAddToCart}
          disabled={outOfStock}
          className={`w-full flex items-center justify-center gap-2 text-white
            py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider
            transition-all duration-300 shadow-md shadow-wine-deep/20
            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-wine-deep ${
              added ? "bg-emerald-600 hover:bg-emerald-600" : "bg-wine-deep hover:bg-wine"
            }`}
        >
          {outOfStock ? (
            <><ShoppingBag size={14} /> Esgotado</>
          ) : added ? (
            <><Check size={14} /> Adicionado!</>
          ) : (
            <><ShoppingBag size={14} /> Comprar</>
          )}
        </button>
      </div>
    </Link>
  );
}
