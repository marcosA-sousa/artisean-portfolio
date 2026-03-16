"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Package,
  ShoppingCart,
  DollarSign,
  Eye,
  MousePointer,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  RefreshCw,
  ShoppingBag,
  Receipt,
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
} from "recharts";
import type { DashboardStats } from "@/types";
import { ORDER_STATUSES } from "@/types";

const STATUS_COLORS: Record<string, string> = {
  pending: "#EAB308",
  confirmed: "#3B82F6",
  paid: "#10B981",
  shipped: "#8B5CF6",
  delivered: "#059669",
  cancelled: "#EF4444",
};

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

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  change,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
  change?: number;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
        {change !== undefined && change !== 0 && (
          <span
            className={`flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${change >= 0 ? "text-emerald-700 bg-emerald-50" : "text-red-600 bg-red-50"
              }`}
          >
            {change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(change)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-xs text-gray-400 mt-1 uppercase tracking-wide font-medium">{label}</p>
    </div>
  );
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-xs">
      <p className="font-semibold text-gray-700 mb-1.5">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }} className="font-medium">
          {entry.name}: {entry.name === "Receita" ? formatCurrency(entry.value) : entry.value}
        </p>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(() => {
    setRefreshing(true);
    fetch("/api/analytics?days=30")
      .then((r) => {
        if (!r.ok) {
          throw new Error(`API erro: ${r.status}`);
        }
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
            totalPageViews: response.data.totalPageViews || 0,
            totalProductClicks: response.data.totalProductClicks || 0,
            totalWhatsappClicks: response.data.totalWhatsappClicks || 0,
            totalAddToCart: response.data.totalAddToCart || 0,
            totalCheckouts: response.data.totalCheckouts || 0,
            averageTicket: response.data.averageTicket || 0,
            prevPageViews: response.data.prevPageViews || 0,
            prevProductClicks: response.data.prevProductClicks || 0,
            prevWhatsappClicks: response.data.prevWhatsappClicks || 0,
            prevOrders: response.data.prevOrders || 0,
            prevRevenue: response.data.prevRevenue || 0,
          };
          
          setStats(completeStats);
        } else {
          console.error("Resposta inválida:", response);
          setStats(null);
        }
        setLoading(false);
        setRefreshing(false);
        setLastUpdated(new Date());
      })
      .catch((error) => {
        console.error("Erro ao carregar analytics:", error);
        setStats(null);
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, [loadStats]);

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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 animate-pulse h-72" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return <p className="text-gray-400">Erro ao carregar dados</p>;

  // Merge daily views + revenue into unified chart data
  const allDates = new Set([
    ...stats.dailyViews.map((d) => d.date),
    ...stats.dailyRevenue.map((d) => d.date),
  ]);
  const dailyChartData = Array.from(allDates)
    .sort()
    .slice(-14)
    .map((date) => ({
      date: formatDate(date),
      Visualizações: stats.dailyViews.find((d) => d.date === date)?.views || 0,
      Receita: stats.dailyRevenue.find((d) => d.date === date)?.revenue || 0,
    }));

  // Order status pie data
  const statusData = stats.ordersByStatus.map((s) => ({
    name: ORDER_STATUSES[s.status]?.label || s.status,
    value: s.count,
    color: STATUS_COLORS[s.status] || "#94a3b8",
  }));

  // Conversion funnel
  const funnelData = [
    { name: "Visualizações", value: stats.totalPageViews, fill: "#8B5CF6" },
    { name: "Cliques", value: stats.totalProductClicks, fill: "#6B1A1A" },
    { name: "Add Carrinho", value: stats.totalAddToCart, fill: "#D97706" },
    { name: "Checkout", value: stats.totalCheckouts, fill: "#059669" },
    { name: "WhatsApp", value: stats.totalWhatsappClicks, fill: "#25D366" },
  ];
  const funnelMax = Math.max(...funnelData.map((d) => d.value), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-sm text-gray-400">Visão geral dos últimos 30 dias</p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[11px] text-gray-400">
              Atualizado {lastUpdated.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button
            onClick={loadStats}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-gray-200 text-gray-600 hover:border-wine hover:text-wine transition-colors disabled:opacity-50"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={Package} label="Produtos Ativos" value={stats.totalProducts} color="bg-blue-500" />
        <StatCard
          icon={ShoppingCart}
          label="Pedidos"
          value={stats.totalOrders}
          color="bg-green-500"
          change={pctChange(stats.totalOrders, stats.prevOrders)}
        />
        <StatCard
          icon={DollarSign}
          label="Receita Total"
          value={formatCurrency(stats.totalRevenue)}
          color="bg-emerald-500"
          change={pctChange(stats.totalRevenue, stats.prevRevenue)}
        />
        <StatCard
          icon={Eye}
          label="Visualizações"
          value={stats.totalPageViews}
          color="bg-purple-500"
          change={pctChange(stats.totalPageViews, stats.prevPageViews)}
        />
        <StatCard
          icon={MousePointer}
          label="Cliques em Produtos"
          value={stats.totalProductClicks}
          color="bg-orange-500"
          change={pctChange(stats.totalProductClicks, stats.prevProductClicks)}
        />
        <StatCard
          icon={Receipt}
          label="Ticket Médio"
          value={stats.averageTicket > 0 ? formatCurrency(stats.averageTicket) : "—"}
          color="bg-indigo-500"
        />
      </div>

      {/* Charts Row 1: Traffic + Revenue | Order Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Area Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Tráfego e Receita — 14 dias</h3>
          {dailyChartData.length === 0 ? (
            <p className="text-sm text-gray-400 py-12 text-center">Nenhum dado disponível</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={dailyChartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area yAxisId="left" type="monotone" dataKey="Visualizações" stroke="#8B5CF6" fill="url(#colorViews)" strokeWidth={2} />
                <Area yAxisId="right" type="monotone" dataKey="Receita" stroke="#059669" fill="url(#colorRevenue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Order Status Donut */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Status dos Pedidos</h3>
          {statusData.length === 0 ? (
            <p className="text-sm text-gray-400 py-12 text-center">Nenhum pedido</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [value, name]}
                    contentStyle={{ borderRadius: "12px", fontSize: "12px", border: "1px solid #e5e7eb" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-2 justify-center">
                {statusData.map((s, i) => (
                  <span key={i} className="flex items-center gap-1.5 text-[10px] text-gray-500">
                    <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                    {s.name} ({s.value})
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Charts Row 2: Top Products Bar | Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Top Produtos — Cliques</h3>
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-gray-400 py-12 text-center">Sem dados suficientes</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(200, stats.topProducts.length * 40)}>
              <BarChart data={stats.topProducts} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                  tickLine={false}
                  axisLine={false}
                  width={120}
                />
                <Tooltip
                  formatter={(value: number) => [value, "Cliques"]}
                  contentStyle={{ borderRadius: "12px", fontSize: "12px", border: "1px solid #e5e7eb" }}
                />
                <Bar dataKey="clicks" fill="#6B1A1A" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Conversion Funnel */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Funil de Conversão</h3>
          <div className="space-y-3">
            {funnelData.map((step, i) => {
              const pct = funnelMax > 0 ? (step.value / funnelMax) * 100 : 0;
              const prevValue = i > 0 ? funnelData[i - 1].value : 0;
              const dropRate = i > 0 && prevValue > 0 ? Math.round(((prevValue - step.value) / prevValue) * 100) : 0;
              return (
                <div key={step.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-gray-600">{step.name}</span>
                    <div className="flex items-center gap-2">
                      {i > 0 && dropRate > 0 && (
                        <span className="text-[10px] text-red-400">-{dropRate}%</span>
                      )}
                      <span className="text-xs font-bold text-gray-800">{step.value}</span>
                    </div>
                  </div>
                  <div className="h-6 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${Math.max(pct, 2)}%`, background: step.fill }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: Low Stock Alerts | Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <AlertTriangle size={14} className="text-orange-500" />
            Estoque Baixo
          </h3>
          {stats.lowStockProducts.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">Todos os produtos com estoque OK</p>
          ) : (
            <div className="space-y-2">
              {stats.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-gray-50 hover:bg-orange-50 transition-colors">
                  <span className="text-sm text-gray-700 truncate max-w-[200px]">{p.name}</span>
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.stock <= 0 ? "bg-red-100 text-red-600" : "bg-orange-100 text-orange-600"
                      }`}
                  >
                    {p.stock <= 0 ? "Esgotado" : `${p.stock} un.`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <ShoppingBag size={14} className="text-wine" />
            Pedidos Recentes
          </h3>
          {stats.recentOrders.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">Nenhum pedido ainda</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[10px] text-gray-400 uppercase tracking-wide border-b border-gray-100">
                    <th className="text-left py-2 px-2">#</th>
                    <th className="text-left py-2 px-2">Cliente</th>
                    <th className="text-center py-2 px-2">Status</th>
                    <th className="text-right py-2 px-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.slice(0, 8).map((order) => {
                    const statusInfo = ORDER_STATUSES[order.status];
                    return (
                      <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="py-2.5 px-2 font-medium text-gray-600">#{order.id}</td>
                        <td className="py-2.5 px-2 text-gray-500 truncate max-w-[100px]">
                          {order.customerName || "—"}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusInfo?.color || "bg-gray-100 text-gray-500"}`}>
                            {statusInfo?.label || order.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-gray-800">
                          {formatCurrency(order.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
