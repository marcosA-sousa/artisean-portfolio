import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logger, AuthenticationError, ValidationError, DatabaseError } from "@/lib/errors";
import { errorResponse, successResponse } from "@/lib/api-response";

/**
 * POST /api/analytics
 * Rastrear evento de analytics (público)
 * Tipos: page_view, product_click, add_to_cart, whatsapp_click, checkout
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, productId, page, metadata } = body;

    if (!type) {
      throw new ValidationError("type é obrigatório");
    }

    const validTypes = ["page_view", "product_click", "add_to_cart", "whatsapp_click", "checkout"];
    if (!validTypes.includes(type)) {
      throw new ValidationError(`type deve ser um dos: ${validTypes.join(", ")}`);
    }

    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const userAgent = req.headers.get("user-agent") || "";

    logger.debug("Analytics event tracked", {
      type,
      productId,
      page,
      ip: ip.substring(0, 3) + "..." // Privacy
    });

    await prisma.analyticsEvent.create({
      data: {
        type,
        productId: productId ? parseInt(productId as unknown as string) : null,
        page: page || null,
        metadata: metadata ? JSON.stringify(metadata) : null,
        ip,
        userAgent,
      },
    });

    return successResponse({ success: true }, 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.warn("Erro ao rastrear analytics", { message: error.message });
      // Não retornar erro 5xx para analytics, manter silencioso
      return successResponse({ success: true });
    }
    return successResponse({ success: true });
  }
}

/**
 * GET /api/analytics
 * Obter métricas de analytics (admin apenas)
 * Parâmetros: days=30 (padrão)
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      logger.warn("GET /analytics sem autenticação");
      throw new AuthenticationError();
    }

    const { searchParams } = new URL(req.url);
    const daysParam = searchParams.get("days") || "30";
    const days = parseInt(daysParam);

    if (isNaN(days) || days < 1 || days > 365) {
      throw new ValidationError("days deve estar entre 1 e 365");
    }

    logger.info("Consultando analytics", {
      days,
      user: session.user.email
    });

    const since = new Date();
    since.setDate(since.getDate() - days);

    const prevSince = new Date();
    prevSince.setDate(prevSince.getDate() - days * 2);

    // Executar queries em paralelo para performance
    const [
      totalProducts,
      totalOrders,
      revenueResult,
      pageViews,
      productClicks,
      whatsappClicks,
      addToCartCount,
      checkoutCount,
      dailyViewsRaw,
      topProductsRaw,
      recentOrders,
      prevPageViewsCount,
      prevProductClicksCount,
      prevWhatsappClicksCount,
      prevOrdersCount,
      prevRevenueResult,
      lowStockProducts,
      pendingOrdersCount,
      ordersInPeriod,
      ordersByStatusRaw,
      categoryDistRaw,
    ] = await Promise.all([
      prisma.product.count({ where: { active: true } }),
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { total: true } }),
      prisma.analyticsEvent.count({
        where: { type: "page_view", createdAt: { gte: since } },
      }),
      prisma.analyticsEvent.count({
        where: { type: "product_click", createdAt: { gte: since } },
      }),
      prisma.analyticsEvent.count({
        where: { type: "whatsapp_click", createdAt: { gte: since } },
      }),
      prisma.analyticsEvent.count({
        where: { type: "add_to_cart", createdAt: { gte: since } },
      }),
      prisma.analyticsEvent.count({
        where: { type: "checkout", createdAt: { gte: since } },
      }),
      prisma.analyticsEvent.findMany({
        where: { type: "page_view", createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      prisma.analyticsEvent.groupBy({
        by: ["productId"],
        where: { type: "product_click", productId: { not: null }, createdAt: { gte: since } },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 10,
      }),
      prisma.order.findMany({
        include: { items: { include: { product: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      // Período anterior para comparação
      prisma.analyticsEvent.count({
        where: { type: "page_view", createdAt: { gte: prevSince, lt: since } },
      }),
      prisma.analyticsEvent.count({
        where: { type: "product_click", createdAt: { gte: prevSince, lt: since } },
      }),
      prisma.analyticsEvent.count({
        where: { type: "whatsapp_click", createdAt: { gte: prevSince, lt: since } },
      }),
      prisma.order.count({
        where: { createdAt: { gte: prevSince, lt: since } },
      }),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { createdAt: { gte: prevSince, lt: since } },
      }),
      // Novos indicadores
      prisma.product.findMany({
        where: { active: true, stock: { lte: 5 } },
        select: { id: true, name: true, stock: true },
        orderBy: { stock: "asc" },
        take: 10,
      }),
      prisma.order.count({ where: { status: "pending" } }),
      prisma.order.findMany({
        where: { createdAt: { gte: since } },
        select: { total: true, createdAt: true },
      }),
      prisma.order.groupBy({
        by: ["status"],
        _count: { id: true },
      }),
      prisma.product.groupBy({
        by: ["category"],
        where: { active: true },
        _count: { id: true },
      }),
    ]);

    // Agregar visualizações diárias
    const dailyMap = new Map<string, number>();
    for (const ev of dailyViewsRaw) {
      const day = ev.createdAt.toISOString().split("T")[0];
      dailyMap.set(day, (dailyMap.get(day) || 0) + 1);
    }
    const dailyViews = Array.from(dailyMap.entries())
      .map(([date, views]) => ({ date, views }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Receita diária
    const dailyRevenueMap = new Map<string, number>();
    for (const order of ordersInPeriod) {
      const day = order.createdAt.toISOString().split("T")[0];
      dailyRevenueMap.set(day, (dailyRevenueMap.get(day) || 0) + order.total);
    }
    const dailyRevenue = Array.from(dailyRevenueMap.entries())
      .map(([date, revenue]) => ({ date, revenue: Math.round(revenue * 100) / 100 }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Enriquecer produtos mais vistos com nomes
    const productIds = topProductsRaw
      .map((t) => t.productId)
      .filter((id): id is number => id !== null);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true },
    });
    const nameMap = new Map(products.map((p) => [p.id, p.name]));
    const topProducts = topProductsRaw.map((t) => ({
      name: nameMap.get(t.productId!) || "Desconhecido",
      clicks: t._count.id,
    }));

    // Pedidos por status
    const ordersByStatus = ordersByStatusRaw.map((s) => ({
      status: s.status,
      count: s._count.id,
    }));

    // Distribuição por categoria
    const categoryDistribution = categoryDistRaw.map((c) => ({
      category: c.category,
      count: c._count.id,
    }));

    // Ticket médio
    const periodOrderCount = ordersInPeriod.length;
    const periodRevenueValue = ordersInPeriod.reduce((acc, o) => acc + o.total, 0);
    const averageTicket = periodOrderCount > 0 ? periodRevenueValue / periodOrderCount : 0;

    // Taxa de conversão
    const conversionRate = pageViews > 0 ? (checkoutCount / pageViews) * 100 : 0;

    logger.info("Analytics consultado com sucesso", {
      days,
      pageViews,
      productClicks,
      totalRevenue: revenueResult._sum.total || 0
    });

    return successResponse({
      period: {
        days,
        from: since.toISOString(),
        to: new Date().toISOString(),
      },
      summary: {
        totalProducts,
        totalOrders,
        totalRevenue: Math.round((revenueResult._sum.total || 0) * 100) / 100,
        totalPageViews: pageViews,
        totalProductClicks: productClicks,
        totalWhatsappClicks: whatsappClicks,
        totalAddToCart: addToCartCount,
        totalCheckouts: checkoutCount,
        averageTicket: Math.round(averageTicket * 100) / 100,
        conversionRate: Math.round(conversionRate * 100) / 100,
        pendingOrdersCount,
      },
      trends: {
        pageViewsChange: pageViews - prevPageViewsCount,
        productClicksChange: productClicks - prevProductClicksCount,
        whatsappClicksChange: whatsappClicks - prevWhatsappClicksCount,
        ordersChange: (revenueResult._sum.total || 0) - (prevRevenueResult._sum.total || 0),
      },
      charts: {
        dailyViews,
        dailyRevenue,
        topProducts,
        ordersByStatus,
        categoryDistribution,
      },
      details: {
        recentOrders: recentOrders.map(order => ({
          ...order,
          items: order.items.map(item => ({
            ...item,
            product: item.product ? {
              ...item.product,
              images: JSON.parse(item.product.images || "[]")
            } : null,
          })),
        })),
        lowStockProducts,
      },
    });
  } catch (error) {
    if (error instanceof AuthenticationError || error instanceof ValidationError) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.error("Erro ao consultar analytics", { message: error.message });
      if (error.name === "PrismaClientKnownRequestError") {
        return errorResponse(new DatabaseError("Erro ao consultar analytics"));
      }
      return errorResponse(error);
    }
    return errorResponse("Erro desconhecido ao consultar analytics");
  }
}

const since = new Date();
since.setDate(since.getDate() - days);

const prevSince = new Date();
prevSince.setDate(prevSince.getDate() - days * 2);

const [
  totalProducts,
  totalOrders,
  revenueResult,
  pageViews,
  productClicks,
  whatsappClicks,
  addToCartCount,
  checkoutCount,
  dailyViewsRaw,
  topProductsRaw,
  recentOrders,
  prevPageViewsCount,
  prevProductClicksCount,
  prevWhatsappClicksCount,
  prevOrdersCount,
  prevRevenueResult,
  lowStockProducts,
  pendingOrdersCount,
  ordersInPeriod,
  ordersByStatusRaw,
  categoryDistRaw,
] = await Promise.all([
  prisma.product.count({ where: { active: true } }),
  prisma.order.count(),
  prisma.order.aggregate({ _sum: { total: true } }),
  prisma.analyticsEvent.count({
    where: { type: "page_view", createdAt: { gte: since } },
  }),
  prisma.analyticsEvent.count({
    where: { type: "product_click", createdAt: { gte: since } },
  }),
  prisma.analyticsEvent.count({
    where: { type: "whatsapp_click", createdAt: { gte: since } },
  }),
  prisma.analyticsEvent.count({
    where: { type: "add_to_cart", createdAt: { gte: since } },
  }),
  prisma.analyticsEvent.count({
    where: { type: "checkout", createdAt: { gte: since } },
  }),
  prisma.analyticsEvent.findMany({
    where: { type: "page_view", createdAt: { gte: since } },
    select: { createdAt: true },
  }),
  prisma.analyticsEvent.groupBy({
    by: ["productId"],
    where: { type: "product_click", productId: { not: null }, createdAt: { gte: since } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 10,
  }),
  prisma.order.findMany({
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
    take: 10,
  }),
  // Previous period for comparison
  prisma.analyticsEvent.count({
    where: { type: "page_view", createdAt: { gte: prevSince, lt: since } },
  }),
  prisma.analyticsEvent.count({
    where: { type: "product_click", createdAt: { gte: prevSince, lt: since } },
  }),
  prisma.analyticsEvent.count({
    where: { type: "whatsapp_click", createdAt: { gte: prevSince, lt: since } },
  }),
  prisma.order.count({
    where: { createdAt: { gte: prevSince, lt: since } },
  }),
  prisma.order.aggregate({
    _sum: { total: true },
    where: { createdAt: { gte: prevSince, lt: since } },
  }),
  // New metrics
  prisma.product.findMany({
    where: { active: true, stock: { lte: 5 } },
    select: { id: true, name: true, stock: true },
    orderBy: { stock: "asc" },
    take: 10,
  }),
  prisma.order.count({ where: { status: "pending" } }),
  prisma.order.findMany({
    where: { createdAt: { gte: since } },
    select: { total: true, createdAt: true },
  }),
  prisma.order.groupBy({
    by: ["status"],
    _count: { id: true },
  }),
  prisma.product.groupBy({
    by: ["category"],
    where: { active: true },
    _count: { id: true },
  }),
]);

// Aggregate daily views
const dailyMap = new Map<string, number>();
for (const ev of dailyViewsRaw) {
  const day = ev.createdAt.toISOString().split("T")[0];
  dailyMap.set(day, (dailyMap.get(day) || 0) + 1);
}
const dailyViews = Array.from(dailyMap.entries())
  .map(([date, views]) => ({ date, views }))
  .sort((a, b) => a.date.localeCompare(b.date));

// Daily revenue from orders
const dailyRevenueMap = new Map<string, number>();
for (const order of ordersInPeriod) {
  const day = order.createdAt.toISOString().split("T")[0];
  dailyRevenueMap.set(day, (dailyRevenueMap.get(day) || 0) + order.total);
}
const dailyRevenue = Array.from(dailyRevenueMap.entries())
  .map(([date, revenue]) => ({ date, revenue: Math.round(revenue * 100) / 100 }))
  .sort((a, b) => a.date.localeCompare(b.date));

// Enrich top products with names
const productIds = topProductsRaw
  .map((t) => t.productId)
  .filter((id): id is number => id !== null);
const products = await prisma.product.findMany({
  where: { id: { in: productIds } },
  select: { id: true, name: true },
});
const nameMap = new Map(products.map((p) => [p.id, p.name]));
const topProducts = topProductsRaw.map((t) => ({
  name: nameMap.get(t.productId!) || "Desconhecido",
  clicks: t._count.id,
}));

// Orders by status
const ordersByStatus = ordersByStatusRaw.map((s) => ({
  status: s.status,
  count: s._count.id,
}));

// Category distribution
const categoryDistribution = categoryDistRaw.map((c) => ({
  category: c.category,
  count: c._count.id,
}));

// Average ticket
const periodOrderCount = ordersInPeriod.length;
const periodRevenueValue = ordersInPeriod.reduce((acc, o) => acc + o.total, 0);
const averageTicket = periodOrderCount > 0 ? periodRevenueValue / periodOrderCount : 0;

return NextResponse.json({
  totalProducts,
  totalOrders,
  totalRevenue: revenueResult._sum.total || 0,
  totalPageViews: pageViews,
  totalProductClicks: productClicks,
  totalWhatsappClicks: whatsappClicks,
  recentOrders,
  dailyViews,
  topProducts,
  totalAddToCart: addToCartCount,
  totalCheckouts: checkoutCount,
  averageTicket: Math.round(averageTicket * 100) / 100,
  prevPageViews: prevPageViewsCount,
  prevProductClicks: prevProductClicksCount,
  prevWhatsappClicks: prevWhatsappClicksCount,
  prevOrders: prevOrdersCount,
  prevRevenue: prevRevenueResult._sum.total || 0,
  lowStockProducts,
  pendingOrdersCount,
  dailyRevenue,
  ordersByStatus,
  categoryDistribution,
});
}
