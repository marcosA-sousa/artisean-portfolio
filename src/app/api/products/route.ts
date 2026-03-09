import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { slugify } from "@/lib/utils";

// GET /api/products - list all products (public)
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const includeInactive = searchParams.get("all") === "true";
    const sort = searchParams.get("sort"); // price_asc, price_desc, newest, name
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const slug = searchParams.get("slug");

    // Single product by slug
    if (slug) {
        const product = await prisma.product.findUnique({
            where: { slug },
        });
        if (!product) {
            return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
        }
        return NextResponse.json({ ...product, images: JSON.parse(product.images) });
    }

    const where: Record<string, unknown> = {};
    if (!includeInactive) where.active = true;
    if (category && category !== "todos") where.category = category;
    if (search) {
        where.name = { contains: search };
    }
    if (minPrice || maxPrice) {
        where.price = {};
        if (minPrice) (where.price as Record<string, number>).gte = parseFloat(minPrice);
        if (maxPrice) (where.price as Record<string, number>).lte = parseFloat(maxPrice);
    }

    let orderBy: Record<string, string> = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { price: "asc" };
    else if (sort === "price_desc") orderBy = { price: "desc" };
    else if (sort === "name") orderBy = { name: "asc" };

    const products = await prisma.product.findMany({
        where,
        orderBy,
    });

    const formatted = products.map((p) => ({
        ...p,
        images: JSON.parse(p.images),
    }));

    return NextResponse.json(formatted);
}

// POST /api/products - create product (admin only)
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { name, price, category, description, measures, images, stock } = body;

    if (!name || !price || !category) {
        return NextResponse.json(
            { error: "Nome, preço e categoria são obrigatórios" },
            { status: 400 }
        );
    }

    const slug = slugify(name);

    const product = await prisma.product.create({
        data: {
            name,
            slug,
            price: parseFloat(price),
            category,
            description: description || null,
            measures: measures || null,
            images: JSON.stringify(images || []),
            stock: stock ? parseInt(stock) : 0,
        },
    });

    return NextResponse.json({ ...product, images: JSON.parse(product.images) }, { status: 201 });
}
