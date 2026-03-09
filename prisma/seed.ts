import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create admin user
  const adminPassword = await hash("Artisean@2026", 12);
  await prisma.user.upsert({
    where: { email: "admin@artisean.com" },
    update: {},
    create: {
      email: "admin@artisean.com",
      password: adminPassword,
      name: "Admin Artisean",
      role: "admin",
    },
  });
  console.log("✅ Admin user created: admin@artisean.com");

  // Products from existing catalog
  const products = [
    {
      name: "Corrente de cruz",
      slug: "corrente-de-cruz",
      price: 10.0,
      category: "prata",
      description: "Corrente delicada com pingente de cruz em prata.",
      measures: "Comprimento: 40cm | Pingente: 2.5×1.5cm",
      images: JSON.stringify(["/assets/cruz-prata-corrente.jpg", "/assets/curz-prata-corrente2.jpg"]),
      stock: 15,
    },
    {
      name: "Colar perolado de cruz",
      slug: "colar-perolado-de-cruz",
      price: 25.0,
      category: "prata",
      description: "Colar artesanal com pérolas naturais e pingente de cruz trançada. Peça exclusiva Artisean.",
      measures: "Comprimento: 42cm | Pingente: 3×2cm",
      images: JSON.stringify(["/assets/curz-perolada-artisean.jpg", "/assets/curz-perolada-artisean2.jpg", "/assets/curz-perolada-artisean3.jpg"]),
      stock: 8,
    },
    {
      name: "Colar perolado de cruz prata (Três cruzes)",
      slug: "colar-perolado-tres-cruzes-prata",
      price: 35.0,
      category: "prata",
      description: "Colar sofisticado com três pingentes de cruz em prata e acabamento perolado. Destaque-se com exclusividade.",
      measures: "Comprimento: 44cm | Pingentes: 2.5×1.5cm cada",
      images: JSON.stringify(["/assets/cruz-prata-perolada.jpg"]),
      stock: 5,
    },
    {
      name: "Colar perolado de cruz prata",
      slug: "colar-perolado-cruz-prata-unica",
      price: 25.0,
      category: "prata",
      description: "Cruz única em prata com detalhes perolados artesanais. Modelo exclusivo feito à mão.",
      measures: "Comprimento: 43cm | Pingente: 3×2cm",
      images: JSON.stringify(["/assets/cruz-prata-perolada-unica.jpg", "/assets/cruz-prata-perolada-unica2.jpg"]),
      stock: 10,
    },
    {
      name: "Colar de cruz com coração",
      slug: "colar-cruz-coracao-dourado",
      price: 35.0,
      category: "dourado",
      description: "Colar dourado com pingente de cruz e coração perolado. Símbolo de fé e amor em uma peça.",
      measures: "Comprimento: 45cm | Pingente: 3.5×2cm",
      images: JSON.stringify(["/assets/cruz-coracao-dourado-perolado.jpg", "/assets/cruz-coracao-dourado-perolado2.jpg"]),
      stock: 7,
    },
    {
      name: "Star pearl bracelet",
      slug: "star-pearl-bracelet",
      price: 8.0,
      category: "prata",
      description: "Pulseira delicada com pérolas e pingente de estrela. Leveza e brilho no seu pulso.",
      measures: "Circunferência: 17cm (ajustável) | Pingente: 1×1cm",
      images: JSON.stringify(["/assets/pulseiras-peroladas-estrela.jpg"]),
      stock: 20,
    },
    {
      name: "Colar perolado dourado três cruzes",
      slug: "colar-perolado-dourado-tres-cruzes",
      price: 35.0,
      category: "dourado",
      description: "Colar dourado com acabamento perolado e três cruzes pendentes. Elegância em cada detalhe.",
      measures: "Comprimento: 46cm | Pingentes: 2×1.5cm cada",
      images: JSON.stringify(["/assets/colar-perolado-dourado-tres-cruzes.jpg", "/assets/colar-perolado-dourado-tres-cruzes2.jpg.jpg"]),
      stock: 6,
    },
    {
      name: "Corrente cruz brilhante",
      slug: "corrente-cruz-brilhante",
      price: 30.0,
      category: "prata",
      description: "Corrente com cruz de acabamento brilhante.",
      measures: "Comprimento: 42cm | Pingente: 3×2cm",
      images: JSON.stringify(["/assets/cruz-corrente-brilho.jpg", "/assets/cruz-corrente-brilho2.jpg"]),
      stock: 12,
    },
    {
      name: "Corrente prata com Cristo",
      slug: "corrente-prata-cristo",
      price: 40.0,
      category: "prata",
      description: "Corrente robusta em prata com pingente de Cristo.",
      measures: "Comprimento: 50cm | Pingente: 4×2.5cm",
      images: JSON.stringify(["/assets/cruz-corrente-prata-cristo.jpg"]),
      stock: 4,
    },
    {
      name: "Kit pulseiras dourado",
      slug: "kit-pulseiras-dourado",
      price: 20.0,
      category: "dourado",
      description: "Kit com pulseiras douradas artesanais.",
      measures: "Circunferência: 17cm (ajustável)",
      images: JSON.stringify(["/assets/kit-pulseiras-dourado.jpg"]),
      stock: 15,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: product,
      create: product,
    });
  }
  console.log(`✅ ${products.length} products seeded`);

  // Seed coupons
  const coupons = [
    { code: "ARTISEAN10", discount: 10, active: true },
    { code: "PRIMEIRACOMPRA", discount: 15, active: true, maxUses: 100 },
  ];

  for (const coupon of coupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {},
      create: coupon,
    });
  }
  console.log("✅ Coupons seeded");

  // Seed some initial config
  const configs = [
    { key: "whatsapp_number", value: "5585981407096" },
    { key: "instagram_url", value: "https://www.instagram.com/artisean.yzk/" },
    { key: "delivery_cities", value: "Fortaleza,Caucaia" },
    { key: "delivery_info", value: "Entrega via Uber Flash (paga pelo cliente). Somente Fortaleza e Caucaia." },
    { key: "pix_key", value: "artisean@email.com" },
  ];

  for (const config of configs) {
    await prisma.siteConfig.upsert({
      where: { key: config.key },
      update: { value: config.value },
      create: config,
    });
  }

  console.log("✅ Site config seeded");
  console.log("🎉 Database seeding complete!");
  console.log("");
  console.log("📧 Admin login: admin@artisean.com");
  console.log("🔑 Admin password: Artisean@2026");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
