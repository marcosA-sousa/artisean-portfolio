import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  try {
    const analytics = await prisma.analyticsEvent.deleteMany();
    console.log(`Deleted ${analytics.count} analytics events`);

    const orderItems = await prisma.orderItem.deleteMany();
    console.log(`Deleted ${orderItems.count} order items`);

    const orders = await prisma.order.deleteMany();
    console.log(`Deleted ${orders.count} orders`);

    console.log("Done! Dashboard reset.");
  } catch (e) {
    console.error("Error:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
