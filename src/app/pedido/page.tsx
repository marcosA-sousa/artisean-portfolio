"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Package, ArrowLeft, Truck, MessageCircle } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUSES } from "@/types";
import Header from "@/components/store/Header";
import Footer from "@/components/store/Footer";
import WhatsAppFloat, { BottomNav } from "@/components/store/FloatingElements";

interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  product: { name: string; images: string[]; slug: string } | null;
}

interface Order {
  id: number;
  total: number;
  discount: number;
  coupon: string | null;
  status: string;
  customerName: string | null;
  customerCity: string | null;
  customerNeighborhood: string | null;
  createdAt: string;
  items: OrderItem[];
}

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) return;

    setLoading(true);
    setError("");
    setOrder(null);

    try {
      const res = await fetch(`/api/orders?id=${orderId.trim()}`);
      if (!res.ok) {
        setError("Pedido não encontrado. Verifique o número.");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setOrder(data);
    } catch {
      setError("Erro ao buscar pedido. Tente novamente.");
    }
    setLoading(false);
  };

  const statusInfo = order
    ? ORDER_STATUSES[order.status] || { label: order.status, color: "bg-gray-100 text-gray-600" }
    : null;

  // Status timeline
  const statusSteps = ["pending", "confirmed", "paid", "shipped", "delivered"];
  const currentStepIndex = order ? statusSteps.indexOf(order.status) : -1;

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <main className="pt-24 pb-20 md:pb-12 px-4">
        <div className="max-w-xl mx-auto">
          {/* Back */}
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-copper mb-6 transition-colors"
          >
            <ArrowLeft size={14} />
            Voltar à loja
          </Link>

          <div className="text-center mb-8">
            <Package size={40} className="mx-auto text-copper mb-3" />
            <h1
              className="text-2xl font-bold text-gray-800 uppercase tracking-wide"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Rastrear Pedido
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Informe o número do seu pedido para acompanhar
            </p>
          </div>

          {/* Search form */}
          <form onSubmit={handleSearch} className="flex gap-2 mb-8">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value.replace(/\D/g, ""))}
                placeholder="Número do pedido (ex: 1)"
                className="w-full pl-11 pr-4 py-3 rounded-full border border-gray-200 bg-white
                  text-sm text-gray-700 placeholder:text-gray-400
                  focus:outline-none focus:ring-2 focus:ring-copper/30 focus:border-copper"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-copper text-white rounded-full text-sm font-semibold hover:bg-copper-light transition-colors disabled:opacity-50"
            >
              {loading ? "..." : "Buscar"}
            </button>
          </form>

          {error && (
            <div className="text-center p-6 bg-white rounded-2xl border border-red-100 text-red-500 text-sm">
              {error}
            </div>
          )}

          {order && statusInfo && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-gray-800">Pedido #{order.id}</h2>
                  <p className="text-xs text-gray-400">
                    {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>

              {/* Status Timeline */}
              {order.status !== "cancelled" && (
                <div className="px-6 py-5 border-b border-gray-100">
                  <div className="flex items-center justify-between relative">
                    {/* Background line */}
                    <div className="absolute top-3 left-0 right-0 h-0.5 bg-gray-200" />
                    <div
                      className="absolute top-3 left-0 h-0.5 bg-copper transition-all duration-500"
                      style={{
                        width: `${Math.max(0, (currentStepIndex / (statusSteps.length - 1)) * 100)}%`,
                      }}
                    />

                    {statusSteps.map((s, i) => {
                      const step = ORDER_STATUSES[s];
                      const isDone = i <= currentStepIndex;
                      return (
                        <div key={s} className="relative flex flex-col items-center z-10">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                              isDone
                                ? "bg-copper text-white"
                                : "bg-gray-200 text-gray-400"
                            }`}
                          >
                            {i + 1}
                          </div>
                          <span className={`text-[9px] mt-1.5 font-medium ${isDone ? "text-copper" : "text-gray-400"}`}>
                            {step?.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {order.status === "cancelled" && (
                <div className="px-6 py-4 border-b border-gray-100 bg-red-50 text-red-600 text-sm text-center font-medium">
                  Este pedido foi cancelado
                </div>
              )}

              {/* Items */}
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                  Itens do Pedido
                </h3>
                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">
                        {item.quantity}x {item.product?.name || "Produto"}
                      </span>
                      <span className="font-medium text-gray-800">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className="px-6 py-4 border-b border-gray-100">
                {order.discount > 0 && (
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-green-600">Desconto ({order.coupon})</span>
                    <span className="text-green-600">- {formatPrice(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gray-800">
                  <span>Total</span>
                  <span className="text-lg">{formatPrice(order.total)}</span>
                </div>
              </div>

              {/* Delivery info */}
              <div className="px-6 py-4 flex items-start gap-3">
                <Truck size={16} className="text-copper shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-gray-700">Entrega via Uber Flash</p>
                  {order.customerCity && (
                    <p className="text-gray-500 text-xs">
                      {order.customerNeighborhood ? `${order.customerNeighborhood}, ` : ""}
                      {order.customerCity}
                    </p>
                  )}
                </div>
              </div>

              {/* WhatsApp */}
              <div className="px-6 pb-6">
                <a
                  href={`https://wa.me/5585981407096?text=${encodeURIComponent(`Olá! Quero saber sobre meu pedido #${order.id}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-full border-2 border-whatsapp text-whatsapp font-semibold text-sm hover:bg-whatsapp hover:text-white transition-all"
                >
                  <MessageCircle size={16} />
                  Dúvidas? Fale no WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
      <WhatsAppFloat />
      <BottomNav />
    </div>
  );
}
