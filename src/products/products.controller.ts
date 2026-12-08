import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HttpCode, HttpStatus } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { CategoryResponseDto } from './dto/category-response.dto.js';
import {
  InternalProductResponseDto,
  ProductResponseDto,
} from './dto/product-response.dto.js';
import { ProductsService } from './products.service.js';

@ApiTags('Products and categories')
@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('products')
  @ApiOkResponse({
    description: 'Public catalog; acquisition cost and stock threshold are omitted',
    type: ProductResponseDto,
    isArray: true,
  })
  listProducts(@Query('categoryId', new ParseIntPipe({ optional: true })) categoryId?: number) {
    return this.productsService.listProducts(categoryId);
  }

  @Get('products/internal')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador', 'Cajero')
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'Internal catalog including acquisition cost and stock threshold',
    type: InternalProductResponseDto,
    isArray: true,
  })
  listInternalProducts(@Query('categoryId', new ParseIntPipe({ optional: true })) categoryId?: number) {
    return this.productsService.listInternalProducts(categoryId);
  }

  @Get('products/internal/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador', 'Cajero')
  @ApiBearerAuth()
  @ApiOkResponse({ type: InternalProductResponseDto })
  getInternalProduct(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.getInternalProduct(id);
  }

  @Get('products/:id')
  @ApiOkResponse({
    description: 'Public product; internal cost is omitted',
    type: ProductResponseDto,
  })
  getProduct(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.getProduct(id);
  }

  @Post('products')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: InternalProductResponseDto })
  createProduct(@Body() input: CreateProductDto) {
    return this.productsService.createProduct(input);
  }

  @Patch('products/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  @ApiBearerAuth()
  @ApiOkResponse({ type: InternalProductResponseDto })
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateProductDto,
  ) {
    return this.productsService.updateProduct(id, input);
  }

  @Delete('products/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteProduct(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.deleteProduct(id);
  }

  @Get('categories')
  @ApiOkResponse({ type: CategoryResponseDto, isArray: true })
  listCategories() {
    return this.productsService.listCategories();
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: CategoryResponseDto })
  createCategory(@Body() input: CreateCategoryDto) {
    return this.productsService.createCategory(input);
  }

  @Patch('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  @ApiBearerAuth()
  @ApiOkResponse({ type: CategoryResponseDto })
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateCategoryDto,
  ) {
    return this.productsService.updateCategory(id, input);
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteCategory(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.deleteCategory(id);
  }
}
