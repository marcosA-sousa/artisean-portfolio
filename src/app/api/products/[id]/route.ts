import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import {
  logger,
  AuthenticationError,
  ValidationError,
  NotFoundError,
  DatabaseError
} from "@/lib/errors";
import { errorResponse, successResponse } from "@/lib/api-response";
import { validate, ValidationSchema } from "@/lib/validation";

/**
 * GET /api/products/[id]
 * Obtém produto por ID
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numId = parseInt(id);

    if (isNaN(numId)) {
      throw new ValidationError("ID do produto inválido");
    }

    logger.debug("GET /products/:id", { id: numId });

    const product = await prisma.product.findUnique({
      where: { id: numId },
    });

    if (!product) {
      throw new NotFoundError("Produto");
    }

    return successResponse({
      ...product,
      images: JSON.parse(product.images || "[]"),
    });
  } catch (error) {
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.error("Erro ao obter produto", { message: error.message });
      return errorResponse(error);
    }
    return errorResponse("Erro desconhecido");
  }
}

/**
 * PUT /api/products/[id]
 * Atualiza produto (admin apenas)
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      logger.warn("PUT /products/:id sem autenticação");
      throw new AuthenticationError();
    }

    const { id } = await params;
    const numId = parseInt(id);

    if (isNaN(numId)) {
      throw new ValidationError("ID do produto inválido");
    }

    const body = await req.json();
    const { name, price, category, description, measures, images, active, stock } = body;

    // Verificar se produto existe
    const existingProduct = await prisma.product.findUnique({
      where: { id: numId },
    });

    if (!existingProduct) {
      throw new NotFoundError("Produto");
    }

    logger.info("Atualizando produto", {
      id: numId,
      fields: Object.keys(body),
      user: session.user.email
    });

    // Validação opcional de campos
    if (name !== undefined) {
      if (typeof name !== "string" || name.length < 3 || name.length > 200) {
        throw new ValidationError("Nome deve ter entre 3 e 200 caracteres");
      }
    }

    if (price !== undefined) {
      const numPrice = parseFloat(price);
      if (isNaN(numPrice) || numPrice < 0) {
        throw new ValidationError("Preço deve ser um número positivo");
      }
    }

    if (category !== undefined) {
      if (!["prata", "dourado"].includes(category)) {
        throw new ValidationError("Categoria deve ser 'prata' ou 'dourado'");
      }
    }

    if (stock !== undefined) {
      const numStock = parseInt(stock);
      if (isNaN(numStock) || numStock < 0) {
        throw new ValidationError("Estoque deve ser um número não-negativo");
      }
    }

    // Construir dados a atualizar
    const data: Record<string, unknown> = {};
    if (name !== undefined) {
      data.name = name;
      data.slug = slugify(name);
    }
    if (price !== undefined) data.price = parseFloat(price as unknown as string);
    if (category !== undefined) data.category = category;
    if (description !== undefined) data.description = description || null;
    if (measures !== undefined) data.measures = measures || null;
    if (images !== undefined) data.images = JSON.stringify(images || []);
    if (active !== undefined) data.active = active;
    if (stock !== undefined) data.stock = parseInt(stock as unknown as string);

    const product = await prisma.product.update({
      where: { id: numId },
      data,
    });

    logger.info("Produto atualizado com sucesso", { id: numId });

    return successResponse({
      ...product,
      images: JSON.parse(product.images || "[]"),
    });
  } catch (error) {
    if (
      error instanceof AuthenticationError ||
      error instanceof ValidationError ||
      error instanceof NotFoundError ||
      error instanceof DatabaseError
    ) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.error("Erro ao atualizar produto", { message: error.message });
      if (error.name === "PrismaClientKnownRequestError") {
        return errorResponse(new DatabaseError("Erro ao atualizar produto no banco de dados"));
      }
      return errorResponse(error);
    }
    return errorResponse("Erro desconhecido ao atualizar");
  }
}

/**
 * DELETE /api/products/[id]
 * Deleta produto (admin apenas)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      logger.warn("DELETE /products/:id sem autenticação");
      throw new AuthenticationError();
    }

    const { id } = await params;
    const numId = parseInt(id);

    if (isNaN(numId)) {
      throw new ValidationError("ID do produto inválido");
    }

    logger.info("Deletando produto", {
      id: numId,
      user: session.user.email
    });

    // Verificar se existe
    const product = await prisma.product.findUnique({
      where: { id: numId },
    });

    if (!product) {
      throw new NotFoundError("Produto");
    }

    await prisma.product.delete({
      where: { id: numId },
    });

    logger.info("Produto deletado com sucesso", { id: numId });

    return successResponse({
      success: true,
      message: "Produto deletado com sucesso",
    });
  } catch (error) {
    if (
      error instanceof AuthenticationError ||
      error instanceof ValidationError ||
      error instanceof NotFoundError ||
      error instanceof DatabaseError
    ) {
      return errorResponse(error);
    }
    if (error instanceof Error) {
      logger.error("Erro ao deletar produto", { message: error.message });
      if (error.name === "PrismaClientKnownRequestError") {
        return errorResponse(new DatabaseError("Erro ao deletar produto do banco de dados"));
      }
      return errorResponse(error);
    }
    return errorResponse("Erro desconhecido ao deletar");
  }
}
