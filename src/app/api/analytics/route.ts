import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// POST /api/analytics - track event (public)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { type, productId, page, metadata } = body;

  if (!type) {
    return NextResponse.json({ error: "Type is required" }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
  const userAgent = req.headers.get("user-agent") || "";

  await prisma.analyticsEvent.create({
    data: {
      type,
      productId: productId ? parseInt(productId) : null,
      page: page || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
      ip,
      userAgent,
    },
  });

  return NextResponse.json({ success: true });
}

// GET /api/analytics - get analytics (admin only)
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get("days") || "30");

  const since = new Date();
  since.setDate(since.getDate() - days);

  const [
    totalProducts,
    totalOrders,
    revenueResult,
    pageViews,
    productClicks,
    whatsappClicks,
    dailyViewsRaw,
    topProductsRaw,
    recentOrders,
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
  });
}
