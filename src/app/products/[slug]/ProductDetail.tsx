"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  Heart,
  Share2,
  Minus,
  Plus,
  Ruler,
  ChevronLeft,
  ChevronRight,
  Truck,
  MessageCircle,
  ZoomIn,
  X,
} from "lucide-react";
import { useCartStore } from "@/store/cart";
import { formatPrice } from "@/lib/utils";
import Header from "@/components/store/Header";
import Footer from "@/components/store/Footer";
import CartSidebar from "@/components/store/CartSidebar";
import WhatsAppFloat, { BottomNav } from "@/components/store/FloatingElements";
import ProductCard from "@/components/store/ProductCard";
import CartToast from "@/components/store/CartToast";
import type { Product } from "@/types";

interface Props {
  product: Product;
  related: Product[];
}

export default function ProductDetail({ product, related }: Props) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);
  const [toastProduct, setToastProduct] = useState<{ name: string; price: number; images: string[] } | null>(null);
  const clearToast = useCallback(() => setToastProduct(null), []);
  const addItem = useCartStore((s) => s.addItem);

  const outOfStock = product.stock <= 0;

  useEffect(() => {
    // Track product view
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "product_click",
        productId: product.id,
        page: `/products/${product.slug}`,
      }),
    }).catch(() => {});

    // Check wishlist
    const wishlist = JSON.parse(localStorage.getItem("artisean-wishlist") || "[]");
    setWishlisted(wishlist.includes(product.id));
  }, [product.id, product.slug]);

  const handleAddToCart = () => {
    if (outOfStock) return;
    for (let i = 0; i < qty; i++) {
      addItem(product);
    }
    setToastProduct({ name: product.name, price: product.price, images: product.images });

    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "add_to_cart", productId: product.id }),
    }).catch(() => {});
  };

  const toggleWishlist = () => {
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

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: product.name, url });
    } else {
      await navigator.clipboard.writeText(url);
      alert("Link copiado!");
    }
  };

  const prevImage = () => {
    setSelectedImage((prev) => (prev === 0 ? product.images.length - 1 : prev - 1));
  };

  const nextImage = () => {
    setSelectedImage((prev) => (prev === product.images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <main className="pt-20 pb-20 md:pb-8">
        <div className="max-w-6xl mx-auto px-4">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-8">
            <Link href="/" className="hover:text-wine transition-colors">
              Início
            </Link>
            <span className="text-gray-300">/</span>
            <Link href="/#produtos" className="hover:text-wine transition-colors">
              Produtos
            </Link>
            <span className="text-gray-300">/</span>
            <span className="text-gray-600 truncate font-medium">{product.name}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
            {/* Images Gallery */}
            <div className="space-y-4">
              {/* Main Image */}
              <div
                className="relative aspect-square rounded-2xl overflow-hidden bg-white shadow-[0_4px_24px_rgba(59,15,15,0.08)] cursor-zoom-in group/zoom"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setZoomPos({
                    x: ((e.clientX - rect.left) / rect.width) * 100,
                    y: ((e.clientY - rect.top) / rect.height) * 100,
                  });
                }}
                onMouseLeave={() => setZoomPos(null)}
                onClick={() => setLightboxOpen(true)}
              >
                <Image
                  src={product.images[selectedImage] || "/placeholder.jpg"}
                  alt={product.name}
                  fill
                  className={`object-cover transition-transform duration-200 ${
                    zoomPos ? "scale-[2]" : "scale-100"
                  }`}
                  style={
                    zoomPos
                      ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` }
                      : undefined
                  }
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />

                {product.images.length > 1 && (
                  <>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        prevImage();
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md hover:bg-white transition-colors z-10"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        nextImage();
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md hover:bg-white transition-colors z-10"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}

                {/* Zoom hint */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxOpen(true);
                  }}
                  className="absolute bottom-4 right-4 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md hover:bg-white transition-colors opacity-0 group-hover/zoom:opacity-100 z-10"
                >
                  <ZoomIn size={16} className="text-gray-700" />
                </button>

                {/* Category badge */}
                <span className="absolute top-4 left-4 bg-wine-deep/90 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider text-white px-3 py-1.5 rounded-full shadow-sm z-10">
                  {product.category}
                </span>

                {outOfStock && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
                    <span className="bg-white text-red-600 font-bold text-sm px-4 py-2 rounded-full">
                      ESGOTADO
                    </span>
                  </div>
                )}
              </div>

              {/* Thumbnails */}
              {product.images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImage(i)}
                      className={`relative w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                        selectedImage === i
                          ? "border-wine shadow-md"
                          : "border-gray-200 hover:border-wine/50"
                      }`}
                    >
                      <Image src={img} alt="" fill className="object-cover" sizes="80px" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="flex flex-col">
              <h1
                className="text-2xl md:text-3xl font-bold text-gray-800 mb-3 leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {product.name}
              </h1>

              <p className="text-3xl font-bold text-wine-deep mb-1">
                {formatPrice(product.price)}
              </p>
              <p className="text-xs text-gray-400 mb-5">pagamento via PIX</p>

              {product.stock > 0 && product.stock <= 5 && (
                <p className="text-sm text-orange-600 font-medium mb-4">
                  ⚡ Últimas {product.stock} unidades!
                </p>
              )}

              {product.description && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">
                    Descrição
                  </h3>
                  <p className="text-gray-600 leading-relaxed">{product.description}</p>
                </div>
              )}

              {product.measures && (
                <div className="flex items-start gap-3 mb-6 p-4 bg-surface-warm rounded-xl">
                  <Ruler size={16} className="text-wine shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-1">Medidas</h3>
                    <p className="text-sm text-gray-500">{product.measures}</p>
                  </div>
                </div>
              )}

              {/* Delivery Info */}
              <div className="flex items-start gap-3 mb-6 p-4 bg-surface-warm rounded-xl">
                <Truck size={16} className="text-wine shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-1">Entrega</h3>
                  <p className="text-sm text-gray-500">
                    Via Uber Flash • Somente Fortaleza e Caucaia
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Frete pago pelo cliente no momento da entrega
                  </p>
                </div>
              </div>

              {/* Quantity + Actions */}
              <div className="space-y-4 mt-auto">
                {!outOfStock && (
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-gray-600">Quantidade:</span>
                    <div className="flex items-center gap-2 border border-gray-200 rounded-full px-1">
                      <button
                        onClick={() => setQty(Math.max(1, qty - 1))}
                        className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center font-semibold text-sm">{qty}</span>
                      <button
                        onClick={() => setQty(Math.min(product.stock, qty + 1))}
                        className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={handleAddToCart}
                    disabled={outOfStock}
                    className="flex-1 flex items-center justify-center gap-2 bg-wine-deep text-white
                      py-3.5 rounded-xl font-semibold text-sm uppercase tracking-wider
                      hover:bg-wine transition-all duration-300 shadow-lg shadow-wine-deep/20 hover:shadow-xl
                      disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-wine-deep"
                  >
                    <ShoppingBag size={18} />
                    {outOfStock ? "Esgotado" : "Adicionar ao Carrinho"}
                  </button>

                  <button
                    onClick={toggleWishlist}
                    className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all duration-300 ${
                      wishlisted
                        ? "bg-red-50 border-red-200 text-red-500"
                        : "border-gray-200 text-gray-400 hover:border-red-200 hover:text-red-400"
                    }`}
                    title={wishlisted ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                  >
                    <Heart size={18} fill={wishlisted ? "currentColor" : "none"} />
                  </button>

                  <button
                    onClick={handleShare}
                    className="w-12 h-12 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:border-wine hover:text-wine transition-all duration-300"
                    title="Compartilhar"
                  >
                    <Share2 size={18} />
                  </button>
                </div>

                {/* WhatsApp direct */}
                <a
                  href={`https://wa.me/5585981407096?text=${encodeURIComponent(
                    `Olá! Tenho interesse no produto: ${product.name} (R$ ${product.price.toFixed(2).replace(".", ",")})\n\nLink: ${typeof window !== "undefined" ? window.location.href : ""}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-whatsapp text-whatsapp font-semibold text-sm uppercase tracking-wider hover:bg-whatsapp hover:text-white transition-all duration-300"
                >
                  <MessageCircle size={18} />
                  Perguntar no WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {related.length > 0 && (
            <section className="mt-20">
              <div className="flex items-center gap-4 mb-8">
                <div className="h-px flex-1 bg-gray-200" />
                <h2
                  className="text-xl font-bold text-gray-800 uppercase tracking-wide whitespace-nowrap"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Produtos Relacionados
                </h2>
                <div className="h-px flex-1 bg-gray-200" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                {related.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
      <CartSidebar />
      <WhatsAppFloat />
      <BottomNav />
      <CartToast product={toastProduct} onClose={clearToast} />

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 bg-black/95 z-[70] flex items-center justify-center" onClick={() => setLightboxOpen(false)}>
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors z-10"
          >
            <X size={20} />
          </button>

          {product.images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevImage(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors z-10"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextImage(); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors z-10"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          <div className="relative w-full h-full max-w-4xl max-h-[85vh] m-4" onClick={(e) => e.stopPropagation()}>
            <Image
              src={product.images[selectedImage] || "/placeholder.jpg"}
              alt={product.name}
              fill
              className="object-contain"
              sizes="100vw"
              quality={95}
            />
          </div>

          {/* Thumbnail strip */}
          {product.images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={(e) => { e.stopPropagation(); setSelectedImage(i); }}
                  className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage === i ? "border-white" : "border-white/30 hover:border-white/60"
                  }`}
                >
                  <Image src={img} alt="" fill className="object-cover" sizes="48px" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
