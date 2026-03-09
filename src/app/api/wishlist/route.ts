import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getSessionId(req: NextRequest): string {
  return req.cookies.get("wishlist_session")?.value || "";
}

// GET /api/wishlist - get wishlist items
export async function GET(req: NextRequest) {
  const sessionId = getSessionId(req);
  if (!sessionId) {
    return NextResponse.json([]);
  }

  const items = await prisma.wishlistItem.findMany({
    where: { sessionId },
    include: { product: true },
    orderBy: { createdAt: "desc" },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const formatted = items.map((item: any) => ({
    ...item,
    product: { ...item.product, images: JSON.parse(item.product.images) },
  }));

  return NextResponse.json(formatted);
}

// POST /api/wishlist - toggle wishlist item
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { productId, sessionId } = body;

  if (!productId || !sessionId) {
    return NextResponse.json({ error: "Dados incompletos" }, { status: 400 });
  }

  // Check if already wishlisted
  const existing = await prisma.wishlistItem.findUnique({
    where: {
      sessionId_productId: { sessionId, productId: parseInt(productId) },
    },
  });

  if (existing) {
    // Remove from wishlist
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return NextResponse.json({ wishlisted: false });
  }

  // Add to wishlist
  await prisma.wishlistItem.create({
    data: { sessionId, productId: parseInt(productId) },
  });

  return NextResponse.json({ wishlisted: true });
}
