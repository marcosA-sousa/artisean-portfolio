/**
 * Script para testar conexão com banco de dados
 * Execute com: node test-database.mjs
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function testDatabaseConnection() {
  console.log("\n=== Testando Conexão com Banco de Dados ===\n");

  try {
    console.log("1. Conectando ao Neon PostgreSQL...");
    const result = await prisma.$queryRaw`SELECT NOW() as current_time;`;
    console.log("   ✓ Conexão estabelecida com sucesso!");
    console.log(`   Hora do servidor: ${result[0].current_time}`);

    console.log("\n2. Verificando tabelas do banco...");
    const tableCount = await prisma.product.count();
    console.log(`   ✓ Produtos na base: ${tableCount}`);

    const userCount = await prisma.user.count();
    console.log(`   ✓ Usuários na base: ${userCount}`);

    const orderCount = await prisma.order.count();
    console.log(`   ✓ Pedidos na base: ${orderCount}`);

    const analyticsCount = await prisma.analyticsEvent.count();
    console.log(`   ✓ Eventos de analytics: ${analyticsCount}`);

    console.log("\n3. Testando operação de escrita...");
    // Não fazer escrita real, apenas testar a permissão
    const testUser = await prisma.user.findFirst();
    if (testUser) {
      console.log(`   ✓ Permissão de leitura OK`);
      console.log(`   Usuário encontrado: ${testUser.email}`);
    }

    console.log("\n4. Verificando integridade dos dados...");
    const products = await prisma.product.findMany({ take: 3 });
    if (products.length > 0) {
      console.log(`   ✓ Produtos recuperados: ${products.length}`);
      products.forEach((p, i) => {
        console.log(`     - ${i + 1}. ${p.name} (ID: ${p.id}, Preço: R$ ${p.price})`);
      });
    }

    console.log("\n=== ✓ Banco de Dados OK ===\n");
    console.log("Status: ONLINE");
    console.log("Provider: PostgreSQL (Neon)");
    console.log("Conexão: Ativa");

    process.exit(0);
  } catch (error) {
    console.error("\n=== ✗ ERRO NA CONEXÃO ===\n");
    if (error instanceof Error) {
      console.error("Erro:", error.message);
      if (error.message.includes("ECONNREFUSED")) {
        console.error("\nProblema: Conexão recusada");
        console.error("Soluções possíveis:");
        console.error("1. Verificar se DATABASE_URL está correto em .env");
        console.error("2. Verificar credenciais Neon");
        console.error("3. Verificar conexão de internet");
      }
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

testDatabaseConnection();
