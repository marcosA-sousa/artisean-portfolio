import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { logger, AuthenticationError, ValidationError, DatabaseError } from "@/lib/errors";
import { errorResponse, successResponse } from "@/lib/api-response";
import { validate, ValidationSchema } from "@/lib/validation";

/**
 * GET /api/products?category=&search=&all=&sort=&minPrice=&maxPrice=&slug=
 * Lista produtos com filtros opcionais
 * Público: retorna apenas produtos ativos
 * Admin (all=true): retorna todos
 */
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const category = searchParams.get("category");
        const search = searchParams.get("search");
        const includeInactive = searchParams.get("all") === "true";
        const sort = searchParams.get("sort");
        const minPrice = searchParams.get("minPrice");
        const maxPrice = searchParams.get("maxPrice");
        const slug = searchParams.get("slug");

        logger.debug("GET /products", {
            category, search, includeInactive, sort, slug
        });

        // Buscar produto único por slug
        if (slug) {
            const product = await prisma.product.findUnique({
                where: { slug },
            });

            if (!product) {
                logger.warn("Produto não encontrado", { slug });
                throw new ValidationError(`Produto não encontrado`, { slug });
            }

            return successResponse({
                ...product,
                images: JSON.parse(product.images || "[]"),
            });
        }

        // Construir where clause para filtros
        const where: Record<string, unknown> = {};
        if (!includeInactive) where.active = true;
        if (category && category !== "todos") where.category = category;

        if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ];
        }

        if (minPrice || maxPrice) {
            where.price = {};
            if (minPrice) {
                const min = parseFloat(minPrice);
                if (isNaN(min)) throw new ValidationError("minPrice inválido");
                (where.price as Record<string, number>).gte = min;
            }
            if (maxPrice) {
                const max = parseFloat(maxPrice);
                if (isNaN(max)) throw new ValidationError("maxPrice inválido");
                (where.price as Record<string, number>).lte = max;
            }
        }

        // Ordenação
        let orderBy: Record<string, string> = { createdAt: "desc" };
        if (sort === "price_asc") orderBy = { price: "asc" };
        else if (sort === "price_desc") orderBy = { price: "desc" };
        else if (sort === "name") orderBy = { name: "asc" };
        else if (sort === "newest") orderBy = { createdAt: "desc" };

        const products = await prisma.product.findMany({
            where,
            orderBy,
        });

        const formatted = products.map((p) => ({
            ...p,
            images: JSON.parse(p.images || "[]"),
        }));

        logger.info("Produtos listados", { count: formatted.length, filters: { search, category, sort } });

        return successResponse(formatted);
    } catch (error) {
        if (error instanceof ValidationError) {
            return errorResponse(error);
        }
        if (error instanceof Error) {
            logger.error("Erro ao listar produtos", { message: error.message });
            if (error.name === "PrismaClientKnownRequestError") {
                return errorResponse(new DatabaseError("Erro ao consultar banco de dados"));
            }
            return errorResponse(error);
        }
        return errorResponse("Erro desconhecido");
    }
}

/**
 * POST /api/products
 * Cria novo produto (admin apenas)
 */
export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            logger.warn("POST /products sem autenticação");
            throw new AuthenticationError();
        }

        const body = await req.json();
        const { name, price, category, description, measures, images, stock } = body;

        // Validação de entrada
        const schema: ValidationSchema = {
            name: {
                type: "string",
                required: true,
                min: 3,
                max: 200,
                message: "Nome deve ter entre 3 e 200 caracteres"
            },
            price: {
                type: "number",
                required: true,
                min: 0,
                message: "Preço deve ser um número positivo"
            },
            category: {
                type: "string",
                required: true,
                enum: ["prata", "dourado"],
                message: "Categoria deve ser 'prata' ou 'dourado'"
            },
            description: { type: "string", required: false, max: 1000 },
            measures: { type: "string", required: false, max: 200 },
            images: {
                type: "array",
                required: false,
                message: "Imagens deve ser um array"
            },
            stock: {
                type: "number",
                required: false,
                min: 0,
                message: "Estoque deve ser um número não-negativo"
            },
        };

        validate({ name, price, category, description, measures, images, stock }, schema);

        logger.info("Criando novo produto", {
            name,
            category,
            price,
            user: session.user.email
        });

        const slug = slugify(name);

        // Verificar slug duplicado
        const existingProduct = await prisma.product.findUnique({
            where: { slug },
        });

        if (existingProduct) {
            logger.warn("Produto com mesmo slug já existe", { slug, newName: name });
            throw new ValidationError("Um produto com este nome já existe");
        }

        const product = await prisma.product.create({
            data: {
                name,
                slug,
                price: parseFloat(price as unknown as string),
                category,
                description: description || null,
                measures: measures || null,
                images: JSON.stringify(images || []),
                stock: stock ? parseInt(stock as unknown as string) : 0,
            },
        });

        logger.info("Produto criado com sucesso", { id: product.id, name });

        return successResponse(
            {
                ...product,
                images: JSON.parse(product.images || "[]"),
            },
            201
        );
    } catch (error) {
        if (error instanceof AuthenticationError || error instanceof ValidationError || error instanceof DatabaseError) {
            return errorResponse(error);
        }
        if (error instanceof Error) {
            logger.error("Erro ao criar produto", { message: error.message });
            if (error.name === "PrismaClientKnownRequestError") {
                return errorResponse(new DatabaseError("Erro ao criar produto no banco de dados"));
            }
            return errorResponse(error);
        }
        return errorResponse("Erro desconhecido ao criar produto");
    }
}
