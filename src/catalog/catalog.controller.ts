
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';

import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';


import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { RolePolicy } from '../auth/role.policy.js';
import { CatalogService } from './catalog.service.js';

const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(250).optional().nullable(),
  isActive: z.boolean().optional(),
});

const categoryUpdateSchema = categorySchema.partial();

const productSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().optional().nullable(),
  sku: z.string().trim().min(1).max(50).optional().nullable(),
  cost: z.string().regex(/^\d+(\.\d{1,2})?$/).max(15),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/).max(15),
  stock: z.coerce.number().int().nonnegative().default(0),
  minStock: z.coerce.number().int().nonnegative().default(0),
  isActive: z.boolean().optional(),
});

const productUpdateSchema = productSchema.partial();

type CategoryInput = z.infer<typeof categorySchema>;
type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
type ProductInput = z.infer<typeof productSchema>;
type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

@Controller('catalog')
@Public()

import { CatalogService } from './catalog.service.js';

@Controller('catalog')

export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  findCategories() {
    return this.catalog.findActiveCategories();
  }

  @Get('products')
  findProducts() {
    return this.catalog.findAvailableProducts();
  }

  @Get('products/:id')
  findProduct(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.findAvailableProduct(id);
  }
}

@Controller('admin/catalog')
export class AdminCatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Post('categories')
  @Can(RolePolicy, 'admin')
  createCategory(@Body({ schema: categorySchema }) body: CategoryInput) {
    return this.catalog.createCategory(body);
  }

  @Patch('categories/:id')
  @Can(RolePolicy, 'admin')
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body({ schema: categoryUpdateSchema }) body: CategoryUpdateInput,
  ) {
    return this.catalog.updateCategory(id, body);
  }

  @Delete('categories/:id')
  @Can(RolePolicy, 'admin')
  @HttpCode(204)
  deactivateCategory(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.deactivateCategory(id);
  }

  @Post('products')
  @Can(RolePolicy, 'admin')
  createProduct(@Body({ schema: productSchema }) body: ProductInput) {
    return this.catalog.createProduct(body);
  }

  @Patch('products/:id')
  @Can(RolePolicy, 'admin')
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body({ schema: productUpdateSchema }) body: ProductUpdateInput,
  ) {
    return this.catalog.updateProduct(id, body);
  }

  @Delete('products/:id')
  @Can(RolePolicy, 'admin')
  @HttpCode(204)
  deactivateProduct(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.deactivateProduct(id);
  }
}
