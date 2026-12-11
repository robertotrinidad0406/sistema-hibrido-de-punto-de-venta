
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
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RolePolicy } from '../auth/role.policy.js';
import { CreateCategoryDto, UpdateCategoryDto } from './category.dto.js';
import { CatalogService } from './catalog.service.js';
import { CreateProductDto, UpdateProductDto } from './product.dto.js';

@Controller('catalog')
@Public()

@ApiTags('Catálogo público')

import { CatalogService } from './catalog.service.js';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Listar categorías activas' })
  findCategories() {
    return this.catalog.findActiveCategories();
  }

  @Get('products')
  @ApiOperation({ summary: 'Listar productos disponibles' })
  findProducts() {
    return this.catalog.findAvailableProducts();
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Consultar un producto disponible' })
  findProduct(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.findAvailableProduct(id);
  }
}

@Controller('admin/catalog')
@ApiTags('Administración del catálogo')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Falta un token válido.' })
@ApiForbiddenResponse({ description: 'Se requiere perfil de administrador.' })
export class AdminCatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Post('categories')
  @Can(RolePolicy, 'admin')
  @ApiOperation({ summary: 'Crear una categoría' })
  createCategory(@Body() body: CreateCategoryDto) {
    return this.catalog.createCategory(body);
  }

  @Patch('categories/:id')
  @Can(RolePolicy, 'admin')
  @ApiOperation({ summary: 'Editar una categoría' })
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCategoryDto,
  ) {
    return this.catalog.updateCategory(id, body);
  }

  @Delete('categories/:id')
  @Can(RolePolicy, 'admin')
  @HttpCode(204)
  @ApiOperation({ summary: 'Desactivar una categoría' })
  deactivateCategory(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.deactivateCategory(id);
  }

  @Post('products')
  @Can(RolePolicy, 'admin')
  @ApiOperation({ summary: 'Crear un producto' })
  createProduct(@Body() body: CreateProductDto) {
    return this.catalog.createProduct(body);
  }

  @Patch('products/:id')
  @Can(RolePolicy, 'admin')
  @ApiOperation({ summary: 'Editar un producto' })
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateProductDto,
  ) {
    return this.catalog.updateProduct(id, body);
  }

  @Delete('products/:id')
  @Can(RolePolicy, 'admin')
  @HttpCode(204)
  @ApiOperation({ summary: 'Desactivar un producto' })
  deactivateProduct(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.deactivateProduct(id);
  }
}
