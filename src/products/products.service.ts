import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';

const publicProductSelect = {
  id: true,
  category_id: true,
  name: true,
  description: true,
  sku: true,
  price: true,
  stock: true,
  is_active: true,
  created_at: true,
  updated_at: true,
  category: { select: { id: true, name: true } },
} as const;

const internalProductSelect = {
  ...publicProductSelect,
  cost: true,
  min_stock: true,
} as const;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(categoryId?: number) {
    return this.prisma.product.findMany({
      where: { is_active: true, ...(categoryId ? { category_id: categoryId } : {}) },
      select: publicProductSelect,
      orderBy: { name: 'asc' },
    });
  }

  async getProduct(id: number) {
    const product = await this.prisma.product.findFirst({
      where: { id, is_active: true },
      select: publicProductSelect,
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async listInternalProducts(categoryId?: number) {
    return this.prisma.product.findMany({
      where: { is_active: true, ...(categoryId ? { category_id: categoryId } : {}) },
      select: internalProductSelect,
      orderBy: { name: 'asc' },
    });
  }

  async getInternalProduct(id: number) {
    const product = await this.prisma.product.findFirst({
      where: { id, is_active: true },
      select: internalProductSelect,
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async createProduct(input: CreateProductDto) {
    try {
      return await this.prisma.product.create({
        data: {
          category_id: input.categoryId,
          name: input.name,
          description: input.description,
          sku: input.sku,
          cost: input.cost,
          price: input.price,
          stock: input.stock ?? 0,
          min_stock: input.minStock ?? 0,
        },
        select: internalProductSelect,
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('A product with this SKU already exists');
      }
      if (this.isForeignKeyViolation(error)) {
        throw new NotFoundException('Category not found');
      }
      throw error;
    }
  }

  async updateProduct(id: number, input: UpdateProductDto) {
    try {
      return await this.prisma.product.update({
        where: { id },
        data: {
          ...(input.categoryId !== undefined && { category_id: input.categoryId }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.sku !== undefined && { sku: input.sku }),
          ...(input.cost !== undefined && { cost: input.cost }),
          ...(input.price !== undefined && { price: input.price }),
          ...(input.stock !== undefined && { stock: input.stock }),
          ...(input.minStock !== undefined && { min_stock: input.minStock }),
          updated_at: new Date(),
        },
        select: internalProductSelect,
      });
    } catch (error) {
      if (this.isRecordNotFound(error)) {
        throw new NotFoundException('Product not found');
      }
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('A product with this SKU already exists');
      }
      if (this.isForeignKeyViolation(error)) {
        throw new NotFoundException('Category not found');
      }
      throw error;
    }
  }

  async deleteProduct(id: number): Promise<void> {
    try {
      await this.prisma.product.update({
        where: { id },
        data: { is_active: false, updated_at: new Date() },
      });
    } catch (error) {
      if (this.isRecordNotFound(error)) {
        throw new NotFoundException('Product not found');
      }
      throw error;
    }
  }

  listCategories() {
    return this.prisma.category.findMany({
      where: { is_active: true },
      orderBy: { name: 'asc' },
    });
  }

  async createCategory(input: CreateCategoryDto) {
    try {
      return await this.prisma.category.create({ data: input });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('A category with this name already exists');
      }
      throw error;
    }
  }

  async updateCategory(id: number, input: UpdateCategoryDto) {
    try {
      return await this.prisma.category.update({
        where: { id },
        data: input,
      });
    } catch (error) {
      if (this.isRecordNotFound(error)) {
        throw new NotFoundException('Category not found');
      }
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('A category with this name already exists');
      }
      throw error;
    }
  }

  async deleteCategory(id: number): Promise<void> {
    try {
      await this.prisma.category.update({
        where: { id },
        data: { is_active: false },
      });
    } catch (error) {
      if (this.isRecordNotFound(error)) {
        throw new NotFoundException('Category not found');
      }
      throw error;
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
  }

  private isForeignKeyViolation(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003';
  }

  private isRecordNotFound(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
  }
}
