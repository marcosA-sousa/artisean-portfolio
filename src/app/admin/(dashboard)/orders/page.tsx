"use client";

import { useEffect, useState, useCallback } from "react";
import { ShoppingCart, Package, MessageCircle, Filter, Download } from "lucide-react";
import { ORDER_STATUSES } from "@/types";

interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  product: { name: string; images: string } | null;
}

interface Order {
  id: number;
  total: number;
  discount: number;
  coupon: string | null;
  status: string;
  customerName: string | null;
  customerPhone: string | null;
  customerCity: string | null;
  customerNeighborhood: string | null;
  createdAt: string;
  items: OrderItem[];
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");

  const loadOrders = useCallback(async () => {
    const url = `/api/orders${statusFilter !== "all" ? `?status=${statusFilter}` : ""}`;
    const res = await fetch(url);
    const response = await res.json();
    setOrders(response.data || []);
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateStatus = async (orderId: number, newStatus: string) => {
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, status: newStatus }),
    });
    loadOrders();
  };

  const sendWhatsApp = (order: Order) => {
    if (!order.customerPhone) return;
    const phone = order.customerPhone.replace(/\D/g, "");
    const statusLabel = ORDER_STATUSES[order.status]?.label || order.status;
    const msg = `Ola ${order.customerName || ""}!\n\nSeu pedido #${order.id} na Artisean esta com status: *${statusLabel}*\n\nTotal: R$ ${order.total.toFixed(2).replace(".", ",")}\n\nQualquer duvida, estamos a disposicao!`;
    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const exportCSV = () => {
    if (orders.length === 0) return;
    const header = ["Pedido","Data","Cliente","Telefone","Cidade","Bairro","Itens","Cupom","Desconto","Total","Status"];
    const rows = orders.map((o) => [
      o.id,
      new Date(o.createdAt).toLocaleDateString("pt-BR"),
      o.customerName || "",
      o.customerPhone || "",
      o.customerCity || "",
      o.customerNeighborhood || "",
      o.items.map((it) => `${it.quantity}x ${it.product?.name || "Removido"}`).join(" | "),
      o.coupon || "",
      o.discount.toFixed(2),
      o.total.toFixed(2),
      ORDER_STATUSES[o.status]?.label || o.status,
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pedidos-artisean-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 animate-pulse">
            <div className="h-5 bg-gray-100 rounded w-32 mb-3" />
            <div className="h-4 bg-gray-100 rounded w-48" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Pedidos</h1>
          <p className="text-sm text-gray-400">
            {orders.length} pedidos encontrados
          </p>
        </div>
        <button
          onClick={exportCSV}
          disabled={orders.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-wine-deep text-white text-sm font-semibold rounded-xl hover:bg-wine transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download size={16} />
          Exportar CSV
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter size={14} className="text-gray-400" />
        <button
          onClick={() => setStatusFilter("all")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
            statusFilter === "all"
              ? "bg-wine text-white"
              : "bg-gray-100 text-gray-500 hover:bg-gray-200"
          }`}
        >
          Todos
        </button>
        {Object.entries(ORDER_STATUSES).map(([key, { label, color }]) => (
          <button
            key={key}
            onClick={() => setStatusFilter(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              statusFilter === key
                ? "bg-wine text-white"
                : `${color} hover:opacity-80`
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <ShoppingCart size={48} className="mx-auto mb-4 text-gray-200" />
          <p className="text-gray-400">Nenhum pedido encontrado</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusInfo = ORDER_STATUSES[order.status] || {
              label: order.status,
              color: "bg-gray-100 text-gray-600",
            };

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-wine/10 flex items-center justify-center">
                      <Package size={14} className="text-wine" />
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-gray-800">
                        Pedido #{order.id}
                      </span>
                      <p className="text-xs text-gray-400">
                        {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                    <p className="text-lg font-bold text-gray-800">
                      R$ {order.total.toFixed(2).replace(".", ",")}
                    </p>
                    {order.coupon && (
                      <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                        {order.coupon}
                      </span>
                    )}
                  </div>
                </div>

                {/* Customer Info */}
                {order.customerName && (
                  <div className="flex flex-wrap items-center gap-3 mb-4 p-3 bg-gray-50 rounded-xl text-sm">
                    <span className="font-medium text-gray-700">
                      👤 {order.customerName}
                    </span>
                    {order.customerPhone && (
                      <span className="text-gray-500">📱 {order.customerPhone}</span>
                    )}
                    {order.customerCity && (
                      <span className="text-gray-500">
                        📍 {order.customerNeighborhood ? `${order.customerNeighborhood}, ` : ""}{order.customerCity}
                      </span>
                    )}
                    {order.customerPhone && (
                      <button
                        onClick={() => sendWhatsApp(order)}
                        className="ml-auto flex items-center gap-1 text-whatsapp hover:text-green-600 font-medium text-xs"
                      >
                        <MessageCircle size={14} />
                        WhatsApp
                      </button>
                    )}
                  </div>
                )}

                {/* Items */}
                <div className="divide-y divide-gray-50 mb-4">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <span className="text-gray-600">
                        {item.quantity}x {item.product?.name || "Produto removido"}
                      </span>
                      <span className="font-medium text-gray-700">
                        R$ {(item.price * item.quantity).toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Status Actions */}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100">
                  <span className="text-xs text-gray-400 mr-2 self-center">Alterar status:</span>
                  {Object.entries(ORDER_STATUSES).map(([key, { label }]) => (
                    <button
                      key={key}
                      onClick={() => updateStatus(order.id, key)}
                      disabled={order.status === key}
                      className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide transition-all
                        ${
                          order.status === key
                            ? "bg-wine text-white cursor-default"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
