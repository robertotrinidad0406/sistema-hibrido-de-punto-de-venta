import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";


const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error("DATABASE_URL no esta configurada.")
}

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
})

async function main() {
    await prisma.role.upsert({
        where: { name: "Administrador" },
        update: {},
        create: {
            name: "Administrador",
            description: "Administra el sistema",
        },
    });

    const celulares = await prisma.category.upsert({
        where: { name: "Celulares" },
        update: {},
        create: { name: "Celulares" },
    });
    const auriculares = await prisma.category.upsert({
        where: { name: "Auriculares" },
        update: {},
        create: { name: "Auriculares" },
    });
    const products = [
        {
            sku: "CEL-SMG-001",
            name: "Samsung S24",
            categotyId: celulares.id,
            cost: 659.99,
            price: 699.99,
            stock: 10,
        },
        {
            sku: "AUR-JBL-001",
            name: "JBL TWS",
            categotyId: auriculares.id,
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
                category: { connect: { id: product.categotyId } },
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