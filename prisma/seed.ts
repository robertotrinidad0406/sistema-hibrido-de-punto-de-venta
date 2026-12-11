import { PasswordHasher } from '@nestjs/authentication';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const passwordHasher = new PasswordHasher();

// Lee una contraseña de prueba del entorno y rechaza valores vacíos o de ejemplo.
function getSeedPassword(name: string): string {
  const password = process.env[name];
  if (!password || password.startsWith('REPLACE_')) {
    throw new Error(`Define ${name} en .env antes de ejecutar el seed.`);
  }
  return password;
}

// Crea o actualiza una cuenta de prueba con la contraseña almacenada como hash.
async function upsertAccount(
  email: string,
  name: string,
  roleId: number,
  password: string,
) {
  const passwordHash = await passwordHasher.hash(password);
  return prisma.user.upsert({
    where: { email },
    update: { name, roleId, passwordHash, isActive: true },
    create: { email, name, roleId, passwordHash },
  });
}

// Resuelve el identificador de un rol o informa si el seed quedó inconsistente.
function getRoleId(roleIds: Map<string, number>, name: string): number {
  const roleId = roleIds.get(name);
  if (roleId === undefined) {
    throw new Error(`No se encontró el rol ${name}.`);
  }
  return roleId;
}

// Carga los roles, cuentas, categorías y productos mínimos para verificar el modelo.
async function seedData(): Promise<void> {
  const roleDefinitions = [
    { name: 'Administrador/Dueño', description: 'Administra el negocio y sus cuentas.' },
    { name: 'Cajero', description: 'Opera ventas de mostrador y caja.' },
    { name: 'Cliente web', description: 'Compra en la tienda en línea.' },
  ];

  const roles = await Promise.all(
    roleDefinitions.map(({ name, description }) =>
      prisma.role.upsert({
        where: { name },
        update: { description },
        create: { name, description },
      }),
    ),
  );
  const roleIds = new Map(roles.map((role) => [role.name, role.id]));

  const admin = await upsertAccount(
    'admin@pos.local',
    'Administrador de prueba',
    getRoleId(roleIds, 'Administrador/Dueño'),
    getSeedPassword('SEED_ADMIN_PASSWORD'),
  );
  await upsertAccount(
    'cajero@pos.local',
    'Cajero de prueba',
    getRoleId(roleIds, 'Cajero'),
    getSeedPassword('SEED_CASHIER_PASSWORD'),
  );
  const customerUser = await upsertAccount(
    'cliente@pos.local',
    'Cliente de prueba',
    getRoleId(roleIds, 'Cliente web'),
    getSeedPassword('SEED_CUSTOMER_PASSWORD'),
  );

  const customer = await prisma.customer.upsert({
    where: { userId: customerUser.id },
    update: { name: customerUser.name, email: customerUser.email },
    create: {
      userId: customerUser.id,
      name: customerUser.name,
      email: customerUser.email,
    },
  });

  const defaultAddress = await prisma.address.findFirst({
    where: { customerId: customer.id, isDefault: true },
  });
  if (!defaultAddress) {
    await prisma.address.create({
      data: {
        customerId: customer.id,
        street: 'Calle de prueba 123',
        city: 'Ciudad de prueba',
        department: 'Departamento de prueba',
        reference: 'Dirección ficticia para pruebas locales.',
        isDefault: true,
      },
    });
  }

  const categories = await Promise.all(
    [
      { name: 'Bebidas', description: 'Bebidas para el catálogo de prueba.' },
      { name: 'Alimentos', description: 'Alimentos para el catálogo de prueba.' },
    ].map(({ name, description }) =>
      prisma.category.upsert({
        where: { name },
        update: { description, isActive: true },
        create: { name, description },
      }),
    ),
  );

  const categoryIds = new Map(categories.map((category) => [category.name, category.id]));
  const products = [
    {
      categoryName: 'Bebidas',
      name: 'Agua embotellada',
      sku: 'DEMO-AGUA-001',
      cost: '5.00',
      price: '10.00',
      stock: 25,
    },
    {
      categoryName: 'Bebidas',
      name: 'Jugo de naranja',
      sku: 'DEMO-JUGO-001',
      cost: '12.00',
      price: '20.00',
      stock: 12,
    },
    {
      categoryName: 'Alimentos',
      name: 'Galletas',
      sku: 'DEMO-GALLETA-001',
      cost: '7.00',
      price: '14.00',
      stock: 18,
    },
  ];

  for (const product of products) {
    const categoryId = categoryIds.get(product.categoryName);
    if (categoryId === undefined) {
      throw new Error(`No se encontró la categoría ${product.categoryName}.`);
    }

    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {
        categoryId,
        name: product.name,
        cost: product.cost,
        price: product.price,
        stock: product.stock,
        isActive: true,
      },
      create: {
        categoryId,
        name: product.name,
        sku: product.sku,
        cost: product.cost,
        price: product.price,
        stock: product.stock,
      },
    });
  }

  console.log('Seed completado: 3 roles, 3 cuentas, 2 categorías y 3 productos.');
  console.log(`Cuenta administradora: ${admin.email}`);
}

// Ejecuta la carga y siempre cierra la conexión de Prisma, propagando cualquier error.
async function main(): Promise<void> {
  try {
    await seedData();
  } finally {
    await prisma.$disconnect();
  }
}

await main();
