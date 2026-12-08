import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export type CategoryResponse = {
  id: number;
  name: string;
  description: string | null;
};

export type ProductResponse = {
  id: number;
  name: string;
  description: string | null;
  sku: string | null;
  price: string;
  stock: number;
  category: CategoryResponse;
};

function formatPrice(price: { toFixed: (decimalPlaces: number) => string }): string {
  return price.toFixed(2);
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveCategories(): Promise<CategoryResponse[]> {

    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, description: true },
    });

    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
      },
    });

    return categories;

  }

  async findAvailableProducts(): Promise<ProductResponse[]> {
    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        stock: { gt: 0 },
        category: { isActive: true },
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        sku: true,
        price: true,
        stock: true,
        category: {

          select: { id: true, name: true, description: true },

          select: {
            id: true,
            name: true,
            description: true,
          },

        },
      },
    });

    return products.map((product) => ({
      ...product,

      price: product.price.toFixed(2),
=======
      price: formatPrice(product.price),

    }));
  }

  async findAvailableProduct(id: number): Promise<ProductResponse> {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        isActive: true,
        stock: { gt: 0 },
        category: { isActive: true },
      },
      select: {
        id: true,
        name: true,
        description: true,
        sku: true,
        price: true,
        stock: true,
        category: {

          select: { id: true, name: true, description: true },

          select: {
            id: true,
            name: true,
            description: true,
          },

        },
      },
    });

    if (!product) {
      throw new NotFoundException('Producto no disponible');
    }

    return {
      ...product,

      price: product.price.toFixed(2),

      price: formatPrice(product.price),

    };
  }
}
