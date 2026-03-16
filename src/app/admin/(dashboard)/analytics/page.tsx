"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Eye,
  MousePointer,
  MessageCircle,
  ShoppingCart,
  ShoppingBag,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Receipt,
  Target,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from "recharts";
import type { DashboardStats } from "@/types";

const CATEGORY_COLORS = ["#6B1A1A", "#8B3A3A", "#D4956A", "#2D6A4F", "#1E40AF", "#7C3AED"];

function pctChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function formatCurrency(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

function MetricCard({
  icon: Icon,
  iconColor,
  label,
  value,
  change,
}: {
  icon: React.ElementType;
  iconColor: string;
  label: string;
  value: string | number;
  change?: number;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon size={16} className={iconColor} />
          <span className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</span>
        </div>
        {change !== undefined && change !== 0 && (
          <span
            className={`flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
              change >= 0 ? "text-emerald-700 bg-emerald-50" : "text-red-600 bg-red-50"
            }`}
          >
            {change >= 0 ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
            {Math.abs(change)}%
          </span>
        )}
      </div>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(() => {
    setRefreshing(true);
    fetch(`/api/analytics?days=${days}`)
      .then((r) => {
        if (!r.ok) throw new Error(`API error: ${r.status}`);
        return r.json();
      })
      .then((response) => {
        if (response.success && response.data) {
          // Preencher campos faltantes com defaults
          const completeStats = {
            ...response.data,
            dailyViews: response.data.dailyViews || [],
            dailyRevenue: response.data.dailyRevenue || [],
            ordersByStatus: response.data.ordersByStatus || [],
            categoryDistribution: response.data.categoryDistribution || [],
            topProducts: response.data.topProducts || [],
          };
          setStats(completeStats);
        } else {
          console.error("Invalid response:", response);
          setStats(null);
        }
        setLoading(false);
        setRefreshing(false);
      })
      .catch((error) => {
        console.error("Error loading analytics:", error);
        setStats(null);
        setLoading(false);
        setRefreshing(false);
      });
  }, [days]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  // Auto-refresh every 30s
  useEffect(() => {
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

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
        <div className="bg-white rounded-2xl p-6 animate-pulse h-72" />
      </div>
    );
  }

  if (!stats) return <p className="text-gray-400">Erro ao carregar</p>;

  // Chart data
  const trafficData = stats.dailyViews.map((dv) => ({
    date: formatDate(dv.date),
    Visualizações: dv.views,
  }));

  const revenueData = stats.dailyRevenue.map((dr) => ({
    date: formatDate(dr.date),
    Receita: dr.revenue,
  }));

  // Category distribution pie
  const categoryData = stats.categoryDistribution.map((c, i) => ({
    name: c.category.charAt(0).toUpperCase() + c.category.slice(1),
    value: c.count,
    color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
  }));

  // Conversion rates
  const clickRate = stats.totalPageViews > 0
    ? ((stats.totalProductClicks / stats.totalPageViews) * 100).toFixed(1)
    : "0";
  const cartRate = stats.totalProductClicks > 0
    ? ((stats.totalAddToCart / stats.totalProductClicks) * 100).toFixed(1)
    : "0";
  const checkoutRate = stats.totalAddToCart > 0
    ? ((stats.totalCheckouts / stats.totalAddToCart) * 100).toFixed(1)
    : "0";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Analytics</h1>
          <p className="text-sm text-gray-400">Métricas de acesso e engajamento</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  days === d
                    ? "bg-wine text-white"
                    : "bg-white border border-gray-200 text-gray-500 hover:border-wine hover:text-wine"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <button
            onClick={loadData}
            disabled={refreshing}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-gray-200 text-gray-500 hover:border-wine hover:text-wine transition-colors disabled:opacity-50"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Metrics Row 1 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={Eye}
          iconColor="text-purple-500"
          label="Visualizações"
          value={stats.totalPageViews}
          change={pctChange(stats.totalPageViews, stats.prevPageViews)}
        />
        <MetricCard
          icon={MousePointer}
          iconColor="text-orange-500"
          label="Cliques Produto"
          value={stats.totalProductClicks}
          change={pctChange(stats.totalProductClicks, stats.prevProductClicks)}
        />
        <MetricCard
          icon={MessageCircle}
          iconColor="text-green-500"
          label="WhatsApp"
          value={stats.totalWhatsappClicks}
          change={pctChange(stats.totalWhatsappClicks, stats.prevWhatsappClicks)}
        />
        <MetricCard
          icon={ShoppingCart}
          iconColor="text-blue-500"
          label="Pedidos"
          value={stats.totalOrders}
          change={pctChange(stats.totalOrders, stats.prevOrders + stats.totalOrders)}
        />
      </div>

      {/* Metrics Row 2: Conversion + Revenue */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={ShoppingBag}
          iconColor="text-amber-500"
          label="Add ao Carrinho"
          value={stats.totalAddToCart}
        />
        <MetricCard
          icon={Target}
          iconColor="text-emerald-500"
          label="Checkouts"
          value={stats.totalCheckouts}
        />
        <MetricCard
          icon={Receipt}
          iconColor="text-indigo-500"
          label="Ticket Médio"
          value={stats.averageTicket > 0 ? formatCurrency(stats.averageTicket) : "—"}
        />
        <MetricCard
          icon={Target}
          iconColor="text-wine"
          label="Taxa de Clique"
          value={`${clickRate}%`}
        />
      </div>

      {/* Conversion Rates Cards */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Taxas de Conversão</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-purple-50 rounded-xl">
            <p className="text-2xl font-bold text-purple-700">{clickRate}%</p>
            <p className="text-[10px] text-purple-500 uppercase tracking-wide mt-1">View → Click</p>
          </div>
          <div className="text-center p-4 bg-amber-50 rounded-xl">
            <p className="text-2xl font-bold text-amber-700">{cartRate}%</p>
            <p className="text-[10px] text-amber-500 uppercase tracking-wide mt-1">Click → Carrinho</p>
          </div>
          <div className="text-center p-4 bg-emerald-50 rounded-xl">
            <p className="text-2xl font-bold text-emerald-700">{checkoutRate}%</p>
            <p className="text-[10px] text-emerald-500 uppercase tracking-wide mt-1">Carrinho → Checkout</p>
          </div>
        </div>
      </div>

      {/* Traffic Chart */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">
          Tráfego Diário — Últimos {days} dias
        </h3>
        {trafficData.length === 0 ? (
          <p className="text-sm text-gray-400 py-12 text-center">Nenhuma visualização registrada</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trafficData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px", border: "1px solid #e5e7eb" }} />
              <Area type="monotone" dataKey="Visualizações" stroke="#8B5CF6" fill="url(#colorTraffic)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Receita Diária</h3>
        {revenueData.length === 0 ? (
          <p className="text-sm text-gray-400 py-12 text-center">Nenhuma venda registrada</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={revenueData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), "Receita"]}
                contentStyle={{ borderRadius: "12px", fontSize: "12px", border: "1px solid #e5e7eb" }}
              />
              <Line type="monotone" dataKey="Receita" stroke="#059669" strokeWidth={2} dot={{ r: 3, fill: "#059669" }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Top Products + Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products Bar */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Top Produtos — Cliques</h3>
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">Sem dados suficientes</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(200, stats.topProducts.length * 40)}>
              <BarChart data={stats.topProducts} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#6b7280" }}
                  tickLine={false}
                  axisLine={false}
                  width={110}
                />
                <Tooltip
                  formatter={(value: number) => [value, "Cliques"]}
                  contentStyle={{ borderRadius: "12px", fontSize: "12px", border: "1px solid #e5e7eb" }}
                />
                <Bar dataKey="clicks" fill="#6B1A1A" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category Distribution Pie */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Produtos por Categoria</h3>
          {categoryData.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">Sem categorias</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} produtos`, name]}
                    contentStyle={{ borderRadius: "12px", fontSize: "12px", border: "1px solid #e5e7eb" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-3 mt-2 justify-center">
                {categoryData.map((c, i) => (
                  <span key={i} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
                    {c.name} ({c.value})
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
