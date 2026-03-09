export interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  category: string;
  description: string | null;
  measures: string | null;
  images: string[];
  stock: number;
  active: boolean;
  createdAt: string;
}

export interface CartItem extends Product {
  qty: number;
}

export interface Order {
  id: number;
  items: OrderItem[];
  total: number;
  discount: number;
  coupon: string | null;
  status: string;
  customerName: string | null;
  customerPhone: string | null;
  customerCity: string | null;
  customerNeighborhood: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: number;
  product?: Product;
}

export interface Coupon {
  id: number;
  code: string;
  discount: number;
  active: boolean;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface AnalyticsEvent {
  id: number;
  type: string;
  productId: number | null;
  page: string | null;
  metadata: string | null;
  createdAt: string;
}

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalPageViews: number;
  totalProductClicks: number;
  totalWhatsappClicks: number;
  recentOrders: Order[];
  dailyViews: { date: string; views: number }[];
  topProducts: { name: string; clicks: number }[];
  totalAddToCart: number;
  totalCheckouts: number;
  averageTicket: number;
  prevPageViews: number;
  prevProductClicks: number;
  prevWhatsappClicks: number;
  prevOrders: number;
  prevRevenue: number;
  lowStockProducts: { id: number; name: string; stock: number }[];
  pendingOrdersCount: number;
  dailyRevenue: { date: string; revenue: number }[];
  ordersByStatus: { status: string; count: number }[];
  categoryDistribution: { category: string; count: number }[];
}

export const ORDER_STATUSES: Record<string, { label: string; color: string }> = {
  pending: { label: "Pendente", color: "bg-yellow-100 text-yellow-700" },
  confirmed: { label: "Confirmado", color: "bg-blue-100 text-blue-700" },
  paid: { label: "Pago", color: "bg-green-100 text-green-700" },
  shipped: { label: "Enviado", color: "bg-purple-100 text-purple-700" },
  delivered: { label: "Entregue", color: "bg-emerald-100 text-emerald-700" },
  cancelled: { label: "Cancelado", color: "bg-red-100 text-red-700" },
};

export const DELIVERY_CITIES = ["Fortaleza", "Caucaia"] as const;
