"use client";

import { useEffect, useState } from "react";
import {
  Package,
  ShoppingCart,
  DollarSign,
  Eye,
  MousePointer,
  MessageCircle,
  TrendingUp,
} from "lucide-react";
import type { DashboardStats } from "@/types";

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}
        >
          <Icon size={18} className="text-white" />
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-xs text-gray-400 mt-1 uppercase tracking-wide font-medium">
        {label}
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics?days=30")
      .then((r) => r.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 animate-pulse">
              <div className="w-10 h-10 rounded-xl bg-gray-100 mb-3" />
              <div className="h-7 bg-gray-100 rounded w-1/2 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) {
    return <p className="text-gray-400">Erro ao carregar dados</p>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-sm text-gray-400">
          Visão geral dos últimos 30 dias
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          icon={Package}
          label="Produtos Ativos"
          value={stats.totalProducts}
          color="bg-blue-500"
        />
        <StatCard
          icon={ShoppingCart}
          label="Pedidos"
          value={stats.totalOrders}
          color="bg-green-500"
        />
        <StatCard
          icon={DollarSign}
          label="Receita Total"
          value={`R$ ${stats.totalRevenue.toFixed(2).replace(".", ",")}`}
          color="bg-emerald-500"
        />
        <StatCard
          icon={Eye}
          label="Visualizações"
          value={stats.totalPageViews}
          color="bg-purple-500"
        />
        <StatCard
          icon={MousePointer}
          label="Cliques em Produtos"
          value={stats.totalProductClicks}
          color="bg-orange-500"
        />
        <StatCard
          icon={MessageCircle}
          label="Cliques WhatsApp"
          value={stats.totalWhatsappClicks}
          color="bg-green-600"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Views */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-copper" />
            Visualizações por Dia
          </h3>
          {stats.dailyViews.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">
              Nenhum dado disponível ainda
            </p>
          ) : (
            <div className="space-y-2">
              {stats.dailyViews.slice(-14).map((day) => (
                <div key={day.date} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0">
                    {new Date(day.date + "T12:00:00").toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </span>
                  <div className="flex-1 bg-gray-100 rounded-full h-3">
                    <div
                      className="bg-copper rounded-full h-3 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (day.views /
                            Math.max(
                              ...stats.dailyViews.map((d) => d.views),
                              1
                            )) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-medium text-gray-600 w-8 text-right">
                    {day.views}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Package size={16} className="text-copper" />
            Produtos Mais Clicados
          </h3>
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">
              Nenhum dado disponível ainda
            </p>
          ) : (
            <div className="space-y-3">
              {stats.topProducts.map((p, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-copper bg-copper/10 w-6 h-6 rounded-full flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-sm text-gray-700 truncate max-w-50">
                      {p.name}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-gray-800">
                    {p.clicks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <ShoppingCart size={16} className="text-copper" />
          Pedidos Recentes
        </h3>
        {stats.recentOrders.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center">
            Nenhum pedido ainda
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                  <th className="text-left py-2 px-2">#</th>
                  <th className="text-left py-2 px-2">Itens</th>
                  <th className="text-right py-2 px-2">Total</th>
                  <th className="text-right py-2 px-2">Data</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="py-3 px-2 font-medium text-gray-600">
                      #{order.id}
                    </td>
                    <td className="py-3 px-2 text-gray-500">
                      {order.items.length} item(s)
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-gray-800">
                      R$ {order.total.toFixed(2).replace(".", ",")}
                    </td>
                    <td className="py-3 px-2 text-right text-gray-400">
                      {new Date(order.createdAt).toLocaleDateString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
