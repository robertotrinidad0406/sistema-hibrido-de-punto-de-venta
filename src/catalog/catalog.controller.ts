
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
import { RolePolicy } from '../auth/role.policy.js';
import { CreateCategoryDto, UpdateCategoryDto } from './category.dto.js';
import { CatalogService } from './catalog.service.js';
import { CreateProductDto, UpdateProductDto } from './product.dto.js';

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
  createCategory(@Body() body: CreateCategoryDto) {
    return this.catalog.createCategory(body);
  }

  @Patch('categories/:id')
  @Can(RolePolicy, 'admin')
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCategoryDto,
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
  createProduct(@Body() body: CreateProductDto) {
    return this.catalog.createProduct(body);
  }

  @Patch('products/:id')
  @Can(RolePolicy, 'admin')
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateProductDto,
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
