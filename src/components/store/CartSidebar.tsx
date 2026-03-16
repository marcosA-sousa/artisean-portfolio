"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Minus, Plus, Trash2, ShoppingBag, MessageCircle } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { formatPrice } from "@/lib/utils";

export default function CartSidebar() {
  const { items, isOpen, discount, coupon } = useCartStore();
  const setOpen = useCartStore((s) => s.setOpen);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const getTotal = useCartStore((s) => s.getTotal);
  const setDiscount = useCartStore((s) => s.setDiscount);
  const clearCart = useCartStore((s) => s.clearCart);
  const getCount = useCartStore((s) => s.getCount);

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [showNameInput, setShowNameInput] = useState(false);
  const [sending, setSending] = useState(false);

  const subtotal = items.reduce((acc, i) => acc + i.price * i.qty, 0);
  const total = getTotal();

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setCouponLoading(true);
    setCouponError("");

    try {
      const res = await fetch(`/api/coupons?code=${encodeURIComponent(code)}`);
      const response = await res.json();
      const couponData = response.data;

      if (couponData && couponData.active) {
        const discountAmount = subtotal * (couponData.discount / 100);
        setDiscount(discountAmount, code);
        setCouponError("");
      } else {
        setCouponError(couponData ? "Cupom expirado ou inativo" : "Cupom inválido");
        setDiscount(0, "");
      }
    } catch {
      setCouponError("Erro ao validar cupom");
    }
    setCouponLoading(false);
  };

  const handleCheckout = async () => {
    if (!customerName.trim()) {
      setShowNameInput(true);
      return;
    }

    setSending(true);

    // Save order to DB
    let orderId = 0;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          coupon: coupon || undefined,
          customerName: customerName.trim(),
        }),
      });
      const response = await res.json();
      orderId = response.data?.id || 0;
    } catch {
      // Continue to WhatsApp even if save fails
    }

    // Track analytics
    try {
      await fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "checkout" }),
      });
    } catch {}

    // Build WhatsApp message
    const phone = "5585981407096";
    let txt = `*NOVO PEDIDO - ARTISEAN*\n`;
    if (orderId) txt += `*Pedido #${orderId}*\n`;
    txt += `---------------------\n`;
    items.forEach((i) => {
      txt += `${i.qty}x ${i.name} — R$ ${(i.price * i.qty).toFixed(2).replace(".", ",")}\n`;
    });
    txt += `---------------------\n`;
    txt += `*Subtotal:* R$ ${subtotal.toFixed(2).replace(".", ",")}\n`;
    if (discount > 0) txt += `*Desconto (${coupon}):* -R$ ${discount.toFixed(2).replace(".", ",")}\n`;
    txt += `*TOTAL: R$ ${total.toFixed(2).replace(".", ",")}*\n\n`;
    txt += `*Cliente:* ${customerName.trim()}\n`;
    txt += `\nOla! Gostaria de finalizar esse pedido.`;

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(txt)}`, "_blank");
    clearCart();
    setOpen(false);
    setCustomerName("");
    setShowNameInput(false);
    setSending(false);
  };

  const handleClose = () => {
    setOpen(false);
    setShowNameInput(false);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-60"
        onClick={handleClose}
      />

      {/* Sidebar */}
      <div className="fixed top-0 right-0 w-full max-w-md h-full bg-surface z-61 shadow-2xl animate-slide-in-right flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-wine/10">
          <div className="flex items-center gap-2">
            <ShoppingBag size={20} className="text-wine" />
            <h3
              className="text-lg font-bold text-gray-800 uppercase tracking-wide"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Sacola
            </h3>
            {items.length > 0 && (
              <span className="text-xs text-gray-400">({getCount()} {getCount() === 1 ? "item" : "itens"})</span>
            )}
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-surface-warm transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <ShoppingBag size={48} className="mx-auto mb-4 opacity-30" />
              <p className="text-sm">Sua sacola está vazia</p>
              <button
                onClick={handleClose}
                className="mt-4 text-wine text-sm font-medium hover:underline"
              >
                Ver produtos
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 p-3 rounded-xl bg-surface-warm border border-wine/10"
                >
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0">
                    <Image
                      src={item.images[0]}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-800 truncate">
                      {item.name}
                    </h4>
                    <p className="text-sm font-bold text-wine-deep mt-0.5">
                      {formatPrice(item.price * item.qty)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => updateQty(item.id, -1)}
                        className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center hover:border-wine text-gray-500 hover:text-wine transition-colors"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-sm font-medium w-6 text-center">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => updateQty(item.id, 1)}
                        className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center hover:border-wine text-gray-500 hover:text-wine transition-colors"
                      >
                        <Plus size={12} />
                      </button>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="ml-auto p-1 text-red-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-wine/10 px-5 py-4 bg-surface-warm/50 space-y-3">
            {/* Coupon */}
            <div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Cupom de desconto"
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-wine/20 focus:border-wine"
                />
                <button
                  onClick={handleApplyCoupon}
                  disabled={couponLoading}
                  className="px-4 py-2 bg-wine-deep text-white text-xs font-semibold rounded-lg uppercase tracking-wide hover:bg-wine transition-colors disabled:opacity-50"
                >
                  {couponLoading ? "..." : "Aplicar"}
                </button>
              </div>
              {couponError && (
                <p className="text-xs text-red-500 mt-1">{couponError}</p>
              )}
              {coupon && !couponError && (
                <p className="text-xs text-green-600 mt-1">✓ Cupom {coupon} aplicado!</p>
              )}
            </div>

            {/* Summary */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Desconto</span>
                  <span>- {formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-gray-800 text-base pt-2 border-t border-gray-200">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {/* Name input (shown when user clicks checkout) */}
            {showNameInput && (
              <div className="animate-fade-in-up">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
                  Seu nome
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && customerName.trim() && handleCheckout()}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-wine/20 focus:border-wine"
                  placeholder="Como podemos te chamar?"
                  autoFocus
                />
              </div>
            )}

            {/* Checkout button */}
            <button
              onClick={handleCheckout}
              disabled={sending || (showNameInput && !customerName.trim())}
              className="w-full flex items-center justify-center gap-2 bg-whatsapp text-white py-3.5 rounded-xl
                font-bold text-sm uppercase tracking-wider shadow-lg shadow-whatsapp/20 hover:shadow-xl hover:brightness-110 transition-all duration-300
                disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <MessageCircle size={18} />
              {sending ? "Abrindo WhatsApp..." : "Comprar pelo WhatsApp"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
