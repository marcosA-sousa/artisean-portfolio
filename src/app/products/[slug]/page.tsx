import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductDetail from "./ProductDetail";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });

  if (!product) return { title: "Produto não encontrado" };

  const images = JSON.parse(product.images) as string[];

  return {
    title: `${product.name} — Artisean`,
    description: product.description || `${product.name} - Joia artesanal exclusiva Artisean`,
    openGraph: {
      title: product.name,
      description: product.description || `Joia artesanal exclusiva`,
      images: images[0] ? [{ url: images[0] }] : [],
      type: "website",
      locale: "pt_BR",
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });

  if (!product || !product.active) {
    notFound();
  }

  const parsed = {
    ...product,
    images: JSON.parse(product.images) as string[],
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };

  // Get related products (same category, excluding self)
  const relatedRaw = await prisma.product.findMany({
    where: {
      category: product.category,
      active: true,
      id: { not: product.id },
    },
    take: 4,
  });

  const related = relatedRaw.map((p: typeof product) => ({
    ...p,
    images: JSON.parse(p.images) as string[],
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: parsed.name,
    description: parsed.description || `${parsed.name} - Joia artesanal exclusiva`,
    image: parsed.images,
    brand: { "@type": "Brand", name: "Artisean" },
    offers: {
      "@type": "Offer",
      price: parsed.price,
      priceCurrency: "BRL",
      availability: parsed.stock > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "Artisean" },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetail product={parsed} related={related} />
    </>
  );
}
