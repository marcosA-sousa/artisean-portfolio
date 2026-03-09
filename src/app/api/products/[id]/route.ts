import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { slugify } from "@/lib/utils";

// GET /api/products/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id: parseInt(id) },
  });

  if (!product) {
    return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
  }

  return NextResponse.json({ ...product, images: JSON.parse(product.images) });
}

// PUT /api/products/[id] - update product (admin only)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const { name, price, category, description, measures, images, active, stock } = body;

  const data: Record<string, unknown> = {};
  if (name !== undefined) {
    data.name = name;
    data.slug = slugify(name);
  }
  if (price !== undefined) data.price = parseFloat(price);
  if (category !== undefined) data.category = category;
  if (description !== undefined) data.description = description;
  if (measures !== undefined) data.measures = measures;
  if (images !== undefined) data.images = JSON.stringify(images);
  if (active !== undefined) data.active = active;
  if (stock !== undefined) data.stock = parseInt(stock);

  const product = await prisma.product.update({
    where: { id: parseInt(id) },
    data,
  });

  return NextResponse.json({ ...product, images: JSON.parse(product.images) });
}

// DELETE /api/products/[id] - delete product (admin only)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.product.delete({ where: { id: parseInt(id) } });

  return NextResponse.json({ success: true });
}
