import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/orders - list orders (admin) or get by id (public with order id)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderId = searchParams.get("id");

  // Public: track single order by ID
  if (orderId) {
    const order = await prisma.order.findUnique({
      where: { id: parseInt(orderId) },
      include: { items: { include: { product: true } } },
    });

    if (!order) {
      return NextResponse.json({ error: "Pedido não encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        product: item.product
          ? { ...item.product, images: JSON.parse(item.product.images) }
          : null,
      })),
    });
  }

  // Admin: list all orders
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const status = searchParams.get("status");
  const where: Record<string, unknown> = {};
  if (status && status !== "all") where.status = status;

  const orders = await prisma.order.findMany({
    where,
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });

  const formatted = orders.map((order) => ({
    ...order,
    items: order.items.map((item) => ({
      ...item,
      product: item.product
        ? { ...item.product, images: JSON.parse(item.product.images) }
        : null,
    })),
  }));

  return NextResponse.json(formatted);
}

// POST /api/orders - create order (public / checkout)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { items, coupon, customerName, customerPhone, customerCity, customerNeighborhood } = body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Carrinho vazio" }, { status: 400 });
  }

  if (!customerName || !customerPhone || !customerCity) {
    return NextResponse.json(
      { error: "Nome, telefone e cidade são obrigatórios" },
      { status: 400 }
    );
  }

  const allowedCities = ["Fortaleza", "Caucaia"];
  if (!allowedCities.includes(customerCity)) {
    return NextResponse.json(
      { error: "Entregamos apenas em Fortaleza e Caucaia" },
      { status: 400 }
    );
  }

  let discount = 0;
  const subtotal = items.reduce(
    (acc: number, item: { price: number; qty: number }) => acc + item.price * item.qty,
    0
  );

  // Validate coupon from database
  if (coupon) {
    const couponRecord = await prisma.coupon.findUnique({
      where: { code: coupon.toUpperCase() },
    });

    if (
      couponRecord &&
      couponRecord.active &&
      (!couponRecord.expiresAt || new Date(couponRecord.expiresAt) > new Date()) &&
      (!couponRecord.maxUses || couponRecord.usedCount < couponRecord.maxUses)
    ) {
      discount = subtotal * (couponRecord.discount / 100);

      // Increment usage count
      await prisma.coupon.update({
        where: { id: couponRecord.id },
        data: { usedCount: { increment: 1 } },
      });
    }
  }

  const total = subtotal - discount;
  const ip = req.headers.get("x-forwarded-for") || "unknown";

  // Decrease stock
  for (const item of items) {
    await prisma.product.update({
      where: { id: item.id },
      data: { stock: { decrement: item.qty } },
    });
  }

  const order = await prisma.order.create({
    data: {
      total,
      discount,
      coupon: coupon?.toUpperCase() || null,
      customerName,
      customerPhone,
      customerCity,
      customerNeighborhood: customerNeighborhood || null,
      customerIp: ip,
      items: {
        create: items.map((item: { id: number; price: number; qty: number }) => ({
          productId: item.id,
          quantity: item.qty,
          price: item.price,
        })),
      },
    },
    include: { items: true },
  });

  return NextResponse.json(order, { status: 201 });
}

// PATCH /api/orders - update order status (admin only)
export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { id, status } = body;

  const validStatuses = ["pending", "confirmed", "paid", "shipped", "delivered", "cancelled"];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const order = await prisma.order.update({
    where: { id: parseInt(id) },
    data: { status },
    include: { items: { include: { product: true } } },
  });

  return NextResponse.json(order);
}
