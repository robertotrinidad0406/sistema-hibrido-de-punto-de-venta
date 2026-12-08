import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { Prisma } from '@prisma/client';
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


type CategoryInput = {
  name: string;
  description?: string | null;
  isActive?: boolean;
};

type ProductInput = {
  categoryId: number;
  name: string;
  description?: string | null;
  sku?: string | null;
  cost: string;
  price: string;
  stock?: number;
  minStock?: number;
  isActive?: boolean;
};

function formatPrice(price: { toFixed: (decimalPlaces: number) => string }): string {
  return price.toFixed(2);
}


@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authentication: AuthenticationContext,
  ) {}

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

  async createCategory(input: CategoryInput) {
    try {
      return await this.prisma.category.create({
        data: {
          name: input.name,
          description: input.description,
          isActive: input.isActive ?? true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya existe una categoría con ese nombre');
      }
      throw error;
    }
  }

  async updateCategory(id: number, input: Partial<CategoryInput>) {
    await this.ensureCategory(id);
    try {
      return await this.prisma.category.update({
        where: { id },
        data: input,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya existe una categoría con ese nombre');
      }
      throw error;
    }
  }

  async deactivateCategory(id: number): Promise<void> {
    await this.ensureCategory(id);
    await this.prisma.category.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async createProduct(input: ProductInput) {
    await this.ensureCategory(input.categoryId);
    const user = this.authentication.requireUser();
    const initialStock = input.stock ?? 0;
    const minimumStock = input.minStock ?? 0;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: {
            categoryId: input.categoryId,
            name: input.name,
            description: input.description,
            sku: input.sku,
            cost: input.cost,
            price: input.price,
            stock: initialStock,
            minStock: minimumStock,
            isActive: input.isActive ?? true,
          },
          include: { category: true },
        });

        if (initialStock > 0) {
          await tx.inventoryMovement.create({
            data: {
              productId: product.id,
              userId: user.id,
              type: 'restock',
              quantityChange: initialStock,
              stockAfter: initialStock,
              notes: 'Stock inicial al crear el producto.',
            },
          });
        }

        return product;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya existe un producto con ese SKU');
      }
      throw error;
    }
  }

  async updateProduct(
    id: number,
    input: Partial<ProductInput>,
  ) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    if (input.categoryId !== undefined) {
      await this.ensureCategory(input.categoryId);
    }

    const user = this.authentication.requireUser();
    const stock = input.stock;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const updated = await tx.product.update({
          where: { id },
          data: {
            categoryId: input.categoryId,
            name: input.name,
            description: input.description,
            sku: input.sku,
            cost: input.cost,
            price: input.price,
            stock,
            minStock: input.minStock,
            isActive: input.isActive,
          },
          include: { category: true },
        });

        if (stock !== undefined && stock !== product.stock) {
          await tx.inventoryMovement.create({
            data: {
              productId: id,
              userId: user.id,
              type: stock > product.stock ? 'restock' : 'adjustment',
              quantityChange: stock - product.stock,
              stockAfter: stock,
              notes: 'Ajuste de stock desde administración.',
            },
          });
        }

        return updated;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya existe un producto con ese SKU');
      }
      throw error;
    }
  }

  async deactivateProduct(id: number): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    await this.prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
  }

  private async ensureCategory(id: number): Promise<void> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }
  }
}
