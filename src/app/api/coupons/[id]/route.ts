import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// PUT /api/coupons/[id] - update coupon (admin only)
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
  const { code, discount, active, maxUses, expiresAt } = body;

  const data: Record<string, unknown> = {};
  if (code !== undefined) data.code = code.toUpperCase();
  if (discount !== undefined) data.discount = parseFloat(discount);
  if (active !== undefined) data.active = active;
  if (maxUses !== undefined) data.maxUses = maxUses ? parseInt(maxUses) : null;
  if (expiresAt !== undefined) data.expiresAt = expiresAt ? new Date(expiresAt) : null;

  const coupon = await prisma.coupon.update({
    where: { id: parseInt(id) },
    data,
  });

  return NextResponse.json(coupon);
}

// DELETE /api/coupons/[id] - delete coupon (admin only)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.coupon.delete({ where: { id: parseInt(id) } });

  return NextResponse.json({ success: true });
}
