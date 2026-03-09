import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/coupons - list coupons (admin) or validate coupon (public)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  // Public: validate a single coupon
  if (code) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!coupon || !coupon.active) {
      return NextResponse.json({ valid: false, error: "Cupom inválido" });
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return NextResponse.json({ valid: false, error: "Cupom expirado" });
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ valid: false, error: "Cupom esgotado" });
    }

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discount: coupon.discount,
    });
  }

  // Admin: list all coupons
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(coupons);
}

// POST /api/coupons - create coupon (admin only)
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { code, discount, maxUses, expiresAt } = body;

  if (!code || !discount) {
    return NextResponse.json(
      { error: "Código e desconto são obrigatórios" },
      { status: 400 }
    );
  }

  if (discount <= 0 || discount > 100) {
    return NextResponse.json(
      { error: "Desconto deve ser entre 1 e 100%" },
      { status: 400 }
    );
  }

  const existing = await prisma.coupon.findUnique({
    where: { code: code.toUpperCase() },
  });

  if (existing) {
    return NextResponse.json(
      { error: "Já existe um cupom com esse código" },
      { status: 409 }
    );
  }

  const coupon = await prisma.coupon.create({
    data: {
      code: code.toUpperCase(),
      discount: parseFloat(discount),
      maxUses: maxUses ? parseInt(maxUses) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  });

  return NextResponse.json(coupon, { status: 201 });
}
