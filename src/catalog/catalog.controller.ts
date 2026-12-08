import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';

import { Public } from '@nestjs/authentication';
import { CatalogService } from './catalog.service.js';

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
