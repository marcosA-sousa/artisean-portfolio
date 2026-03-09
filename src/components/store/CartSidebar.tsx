"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Minus, Plus, Trash2, ShoppingBag, MessageCircle, MapPin, Truck, CreditCard } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { formatPrice } from "@/lib/utils";
import { DELIVERY_CITIES } from "@/types";

type CheckoutStep = "cart" | "delivery" | "confirm";

export default function CartSidebar() {
  const { items, isOpen, discount, coupon } = useCartStore();
  const setOpen = useCartStore((s) => s.setOpen);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const getTotal = useCartStore((s) => s.getTotal);
  const setDiscount = useCartStore((s) => s.setDiscount);
  const clearCart = useCartStore((s) => s.clearCart);
  const getCount = useCartStore((s) => s.getCount);

  const [step, setStep] = useState<CheckoutStep>("cart");
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  // Delivery form
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCity, setCustomerCity] = useState("Fortaleza");
  const [customerNeighborhood, setCustomerNeighborhood] = useState("");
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
      const data = await res.json();

      if (data.valid) {
        const discountAmount = subtotal * (data.discount / 100);
        setDiscount(discountAmount, code);
        setCouponError("");
      } else {
        setCouponError(data.error || "Cupom inválido");
        setDiscount(0, "");
      }
    } catch {
      setCouponError("Erro ao validar cupom");
    }
    setCouponLoading(false);
  };

  const handleProceedToDelivery = () => {
    if (items.length === 0) return;
    setStep("delivery");
  };

  const handleCheckout = async () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      alert("Preencha nome e telefone");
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
          customerPhone: customerPhone.trim(),
          customerCity,
          customerNeighborhood: customerNeighborhood.trim() || undefined,
        }),
      });
      const data = await res.json();
      orderId = data.id || 0;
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
    let txt = `*🛍️ NOVO PEDIDO - ARTISEAN*\n`;
    if (orderId) txt += `*Pedido #${orderId}*\n`;
    txt += `---------------------\n`;
    items.forEach((i) => {
      txt += `${i.qty}x ${i.name} — R$ ${(i.price * i.qty).toFixed(2).replace(".", ",")}\n`;
    });
    txt += `---------------------\n`;
    txt += `*Subtotal:* R$ ${subtotal.toFixed(2).replace(".", ",")}\n`;
    if (discount > 0) txt += `*Desconto (${coupon}):* -R$ ${discount.toFixed(2).replace(".", ",")}\n`;
    txt += `*TOTAL: R$ ${total.toFixed(2).replace(".", ",")}*\n\n`;
    txt += `👤 *Cliente:* ${customerName}\n`;
    txt += `📱 *Telefone:* ${customerPhone}\n`;
    txt += `📍 *Entrega:* ${customerNeighborhood ? customerNeighborhood + ", " : ""}${customerCity}\n`;
    txt += `🚗 *Frete:* Uber Flash (pago pelo cliente)\n\n`;
    txt += `💳 *Pagamento:* Pix\n`;
    txt += `Aguardo confirmação do Pix para enviar! 🙏`;

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(txt)}`, "_blank");
    clearCart();
    setOpen(false);
    setStep("cart");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerNeighborhood("");
    setSending(false);
  };

  const handleClose = () => {
    setOpen(false);
    setStep("cart");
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
      <div className="fixed top-0 right-0 w-full max-w-md h-full bg-white z-61 shadow-2xl animate-slide-in-right flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            {step === "delivery" ? (
              <>
                <MapPin size={20} className="text-copper" />
                <h3
                  className="text-lg font-bold text-gray-800 uppercase tracking-wide"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Entrega
                </h3>
              </>
            ) : (
              <>
                <ShoppingBag size={20} className="text-copper" />
                <h3
                  className="text-lg font-bold text-gray-800 uppercase tracking-wide"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Carrinho
                </h3>
                <span className="text-xs text-gray-400">({getCount()} itens)</span>
              </>
            )}
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {step === "delivery" ? (
          /* DELIVERY STEP */
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Delivery info banner */}
            <div className="flex items-start gap-2 p-3 bg-copper/5 border border-copper/10 rounded-xl">
              <Truck size={16} className="text-copper shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-gray-700">Entrega via Uber Flash</p>
                <p className="text-[11px] text-gray-500">Somente Fortaleza e Caucaia. Frete pago pelo cliente.</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
                Seu Nome *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper"
                placeholder="Nome completo"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
                WhatsApp / Telefone *
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper"
                placeholder="(85) 99999-0000"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
                Cidade *
              </label>
              <select
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper bg-white"
              >
                {DELIVERY_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
                Bairro
              </label>
              <input
                type="text"
                value={customerNeighborhood}
                onChange={(e) => setCustomerNeighborhood(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper"
                placeholder="Seu bairro"
              />
            </div>

            {/* Pix info */}
            <div className="flex items-start gap-2 p-3 bg-green-50 border border-green-100 rounded-xl">
              <CreditCard size={16} className="text-green-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-gray-700">Pagamento via Pix</p>
                <p className="text-[11px] text-gray-500">Após enviar o pedido pelo WhatsApp, enviaremos a chave Pix para pagamento.</p>
              </div>
            </div>

            {/* Summary */}
            <div className="space-y-1.5 text-sm border-t border-gray-100 pt-3">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal ({getCount()} itens)</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Desconto ({coupon})</span>
                  <span>- {formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-gray-800 text-base pt-2 border-t border-gray-200">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>
          </div>
        ) : (
          /* CART STEP */
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {items.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <ShoppingBag size={48} className="mx-auto mb-4 opacity-30" />
                <p className="text-sm">Seu carrinho está vazio</p>
                <button
                  onClick={handleClose}
                  className="mt-4 text-copper text-sm font-medium hover:underline"
                >
                  Ver produtos
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100"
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
                      <p className="text-sm font-bold text-copper mt-0.5">
                        {formatPrice(item.price * item.qty)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateQty(item.id, -1)}
                          className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center hover:border-copper text-gray-500 hover:text-copper transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-medium w-6 text-center">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => updateQty(item.id, 1)}
                          className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center hover:border-copper text-gray-500 hover:text-copper transition-colors"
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
        )}

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-4 bg-gray-50/50 space-y-3">
            {step === "cart" && (
              <>
                {/* Coupon */}
                <div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Cupom de desconto"
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper"
                    />
                    <button
                      onClick={handleApplyCoupon}
                      disabled={couponLoading}
                      className="px-4 py-2 bg-copper text-white text-xs font-semibold rounded-lg uppercase tracking-wide hover:bg-copper-light transition-colors disabled:opacity-50"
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

                {/* To delivery */}
                <button
                  onClick={handleProceedToDelivery}
                  className="w-full flex items-center justify-center gap-2 bg-linear-to-r from-wine to-copper text-white py-3.5 rounded-full
                    font-bold text-sm uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300"
                >
                  <MapPin size={18} />
                  Dados de Entrega
                </button>
              </>
            )}

            {step === "delivery" && (
              <div className="space-y-3">
                <button
                  onClick={() => setStep("cart")}
                  className="w-full py-2.5 rounded-full border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  ← Voltar ao Carrinho
                </button>
                <button
                  onClick={handleCheckout}
                  disabled={sending || !customerName.trim() || !customerPhone.trim()}
                  className="w-full flex items-center justify-center gap-2 bg-whatsapp text-white py-3.5 rounded-full
                    font-bold text-sm uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300
                    disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MessageCircle size={18} />
                  {sending ? "Enviando..." : "Finalizar pelo WhatsApp"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
