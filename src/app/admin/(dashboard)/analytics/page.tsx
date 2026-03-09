"use client";

import { useEffect, useState } from "react";
import { Eye, MousePointer, MessageCircle, ShoppingCart, TrendingUp, BarChart3 } from "lucide-react";
import type { DashboardStats } from "@/types";

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?days=${days}`)
      .then((r) => r.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [days]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-100 rounded w-48 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 animate-pulse">
              <div className="h-6 bg-gray-100 rounded w-12 mb-2" />
              <div className="h-4 bg-gray-100 rounded w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return <p className="text-gray-400">Erro ao carregar</p>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Analytics</h1>
          <p className="text-sm text-gray-400">
            Métricas de acesso e engajamento
          </p>
        </div>
        <div className="flex gap-2">
          {[7, 14, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                days === d
                  ? "bg-copper text-white"
                  : "bg-white border border-gray-200 text-gray-500 hover:border-copper hover:text-copper"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 text-purple-500 mb-2">
            <Eye size={16} />
            <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Visualizações
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-800">
            {stats.totalPageViews}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 text-orange-500 mb-2">
            <MousePointer size={16} />
            <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Cliques Produto
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-800">
            {stats.totalProductClicks}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 text-green-500 mb-2">
            <MessageCircle size={16} />
            <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
              WhatsApp
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-800">
            {stats.totalWhatsappClicks}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 text-blue-500 mb-2">
            <ShoppingCart size={16} />
            <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Pedidos
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-800">
            {stats.totalOrders}
          </p>
        </div>
      </div>

      {/* Daily traffic chart */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-6">
          <TrendingUp size={16} className="text-copper" />
          Tráfego Diário — Últimos {days} dias
        </h3>
        {stats.dailyViews.length === 0 ? (
          <p className="text-sm text-gray-400 py-12 text-center">
            Nenhuma visualização registrada neste período
          </p>
        ) : (
          <div className="space-y-2.5">
            {stats.dailyViews.map((day) => {
              const max = Math.max(...stats.dailyViews.map((d) => d.views), 1);
              const pct = (day.views / max) * 100;
              return (
                <div key={day.date} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-24 flex-shrink-0">
                    {new Date(day.date + "T12:00:00").toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      weekday: "short",
                    })}
                  </span>
                  <div className="flex-1 bg-gray-100 rounded-full h-4">
                    <div
                      className="bg-gradient-to-r from-copper to-copper-light rounded-full h-4 transition-all duration-700"
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-gray-600 w-10 text-right">
                    {day.views}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Top Products */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-4">
          <BarChart3 size={16} className="text-copper" />
          Top Produtos por Cliques
        </h3>
        {stats.topProducts.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center">
            Sem dados suficientes
          </p>
        ) : (
          <div className="divide-y divide-gray-50">
            {stats.topProducts.map((p, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                      i === 0
                        ? "bg-yellow-100 text-yellow-700"
                        : i === 1
                        ? "bg-gray-100 text-gray-600"
                        : i === 2
                        ? "bg-orange-100 text-orange-700"
                        : "bg-gray-50 text-gray-400"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="text-sm text-gray-700">{p.name}</span>
                </div>
                <span className="text-sm font-bold text-gray-800">
                  {p.clicks} cliques
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
