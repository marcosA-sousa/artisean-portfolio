import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logger, AuthenticationError, ValidationError, DatabaseError } from "@/lib/errors";
import { errorResponse, successResponse } from "@/lib/api-response";

/**
 * GET /api/orders?id=123 - Rastrear pedido por ID (público)
 * GET /api/orders?status=pending - Listar pedidos (admin)
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("id");
    const status = searchParams.get("status");

    // Rastreamento público de pedido por ID
    if (orderId) {
      logger.debug("Tracking order by ID", { orderId });
      const numOrderId = parseInt(orderId);

      if (isNaN(numOrderId)) {
        throw new ValidationError("ID do pedido inválido");
      }

      const order = await prisma.order.findUnique({
        where: { id: numOrderId },
        include: { items: { include: { product: true } } },
      });

      if (!order) {
        throw new ValidationError("Pedido não encontrado");
      }

      return successResponse({
        ...order,
        items: order.items.map((item) => ({
          ...item,
          product: item.product
            ? { ...item.product, images: JSON.parse(item.product.images || "[]") }
            : null,
        })),
      });
    }

    // Listagem de pedidos (admin apenas)
    const session = await auth();
    if (!session?.user) {
      logger.warn("GET /orders sem autenticação");
      throw new AuthenticationError();
    }

    logger.info("Listando pedidos", {
      status,
      user: session.user.email
    });

    const where: Record<string, unknown> = {};
    if (status && status !== "all") {
      const validStatuses = ["pending", "processing", "completed", "cancelled"];
      if (!validStatuses.includes(status)) {
        throw new ValidationError("Status de pedido inválido");
      }
      where.status = status;
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: { product: true }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const formatted = orders.map((order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        product: item.product
          ? { ...item.product, images: JSON.parse(item.product.images || "[]") }
          : null,
      })),
    }));

    logger.info("Pedidos listados", { count: formatted.length });

    return successResponse(formatted);
  } catch (error) {
    if (error instanceof AuthenticationError || error instanceof ValidationError) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.error("Erro ao listar pedidos", { message: error.message });
      if (error.name === "PrismaClientKnownRequestError") {
        return errorResponse(new DatabaseError("Erro ao consultar pedidos"));
      }
      return errorResponse(error);
    }
    return errorResponse("Erro desconhecido");
  }
}

/**
 * POST /api/orders
 * Cria novo pedido (checkout público)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items, coupon, customerName, customerPhone, customerCity, customerNeighborhood } = body;

    logger.debug("Criando novo pedido", {
      itemCount: items?.length,
      customerCity
    });

    // Validação de carrinho
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new ValidationError("Carrinho vazio ou inválido");
    }

    // Validação de dados do cliente
    if (!customerName || !customerPhone || !customerCity) {
      throw new ValidationError("Nome, telefone e cidade são obrigatórios", {
        missingFields: [
          !customerName && "Nome",
          !customerPhone && "Telefone",
          !customerCity && "Cidade",
        ].filter(Boolean),
      });
    }

    // Validação de comprimento de campos
    if (customerName.length < 3 || customerName.length > 100) {
      throw new ValidationError("Nome deve ter entre 3 e 100 caracteres");
    }

    const allowedCities = ["Fortaleza", "Caucaia"];
    if (!allowedCities.includes(customerCity)) {
      throw new ValidationError(`Entregas apenas em: ${allowedCities.join(", ")}`);
    }

    // Calcular subtotal
    let discount = 0;
    const subtotal = items.reduce(
      (acc, item) => acc + (item.price * item.qty),
      0
    );

    if (subtotal <= 0) {
      throw new ValidationError("Valor total inválido");
    }

    // Validar cupom se fornecido
    if (coupon) {
      const couponCode = coupon.toUpperCase().trim();
      const couponRecord = await prisma.coupon.findUnique({
        where: { code: couponCode },
      });

      if (couponRecord) {
        const isExpired = couponRecord.expiresAt && new Date(couponRecord.expiresAt) < new Date();
        const isMaxed = couponRecord.maxUses && couponRecord.usedCount >= couponRecord.maxUses;

        if (couponRecord.active && !isExpired && !isMaxed) {
          discount = subtotal * (couponRecord.discount / 100);
          logger.info("Cupom aplicado", {
            code: couponCode,
            discount
          });

          // Incrementar uso
          await prisma.coupon.update({
            where: { id: couponRecord.id },
            data: { usedCount: { increment: 1 } },
          });
        } else {
          logger.warn("Cupom inválido ou expirado", {
            code: couponCode,
            isExpired,
            isMaxed,
            active: couponRecord.active
          });
        }
      }
    }

    const total = Math.max(0, subtotal - discount);
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";

    // Decrementar estoque para cada item
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.id },
        select: { stock: true, name: true },
      });

      if (!product) {
        throw new ValidationError(`Produto ${item.id} não encontrado`);
      }

      if (product.stock < item.qty) {
        throw new ValidationError(
          `Estoque insuficiente para ${product.name} (disponível: ${product.stock})`
        );
      }

      await prisma.product.update({
        where: { id: item.id },
        data: { stock: { decrement: item.qty } },
      });
    }

    // Criar pedido
    const order = await prisma.order.create({
      data: {
        total,
        discount,
        coupon: coupon ? coupon.toUpperCase() : null,
        customerName,
        customerPhone,
        customerCity,
        customerNeighborhood: customerNeighborhood || null,
        customerIp: ip,
        status: "pending",
        items: {
          create: items.map((item) => ({
            productId: item.id,
            quantity: item.qty,
            price: item.price,
          })),
        },
      },
      include: { items: true },
    });

    logger.info("Pedido criado com sucesso", {
      orderId: order.id,
      total,
      discount
    });

    return successResponse(order, 201);
  } catch (error) {
    if (error instanceof ValidationError || error instanceof DatabaseError) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.error("Erro ao criar pedido", { message: error.message });
      if (error.name === "PrismaClientKnownRequestError") {
        return errorResponse(new DatabaseError("Erro ao criar pedido"));
      }
      return errorResponse(error);
    }
    return errorResponse("Erro desconhecido ao criar pedido");
  }
}

/**
 * PUT /api/orders
 * Atualiza status do pedido (admin apenas)
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      throw new AuthenticationError();
    }

    const body = await req.json();
    const { id, status } = body;

    if (!id || !status) {
      throw new ValidationError("ID e status são obrigatórios");
    }

    const validStatuses = ["pending", "confirmed", "paid", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
      throw new ValidationError("Status inválido");
    }

    logger.info("Atualizando status do pedido", { orderId: id, status });

    const order = await prisma.order.update({
      where: { id: parseInt(id) },
      data: { status },
      include: { items: { include: { product: true } } },
    });

    return successResponse(order);
  } catch (error) {
    if (error instanceof AuthenticationError || error instanceof ValidationError) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.error("Erro ao atualizar pedido", { message: error.message });
      if (error.name === "PrismaClientKnownRequestError") {
        return errorResponse(new DatabaseError("Erro ao atualizar pedido"));
      }
      return errorResponse(error);
    }
    return errorResponse("Erro desconhecido ao atualizar pedido");
  }
}
