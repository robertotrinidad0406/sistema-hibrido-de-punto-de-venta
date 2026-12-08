import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import * as bcrypt from 'bcryptjs';
import { Roles } from '../src/auth/roles.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be configured');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  for (const [name, description] of [
    [Roles.ADMIN, 'Administra el sistema'],
    [Roles.CASHIER, 'Opera ventas en el punto de venta'],
    [Roles.CUSTOMER, 'Cliente del catálogo web'],
  ] as const) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description },
    });
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail || adminPassword) {
    if (!adminEmail || !adminPassword) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must both be configured');
    }
    if (Buffer.byteLength(adminPassword) < 8 || Buffer.byteLength(adminPassword) > 72) {
      throw new Error('ADMIN_PASSWORD must be between 8 and 72 bytes');
    }

    await prisma.user.upsert({
      where: { email: adminEmail.toLowerCase() },
      update: {},
      create: {
        name: process.env.ADMIN_NAME ?? 'Administrador',
        email: adminEmail.toLowerCase(),
        password_hash: await bcrypt.hash(adminPassword, 12),
        role: { connect: { name: Roles.ADMIN } },
      },
    });
  }

  const categories = await Promise.all([
    prisma.category.upsert({
      where: { name: 'Celulares' },
      update: {},
      create: { name: 'Celulares' },
    }),
    prisma.category.upsert({
      where: { name: 'Auriculares' },
      update: {},
      create: { name: 'Auriculares' },
    }),
  ]);
  const products = [
    {
      sku: 'CEL-SMG-001',
      name: 'Samsung S24',
      categoryId: categories[0].id,
      cost: 659.99,
      price: 699.99,
      stock: 10,
    },
    {
      sku: 'AUR-JBL-001',
      name: 'JBL TWS',
      categoryId: categories[1].id,
      cost: 20.55,
      price: 22.99,
      stock: 15,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: {
        sku: product.sku,
        name: product.name,
        category_id: product.categoryId,
        cost: product.cost,
        price: product.price,
        stock: product.stock,
      },
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
