import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolePolicy } from '../auth/role.policy.js';
import { CartItemDto, UpdateCartItemDto } from './cart.dto.js';
import { CartService } from './cart.service.js';

@Controller('cart')
@Can(RolePolicy, 'client')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  getCart() {
    return this.cart.getCart();
  }

  @Post('items')
  addItem(@Body() body: CartItemDto) {
    return this.cart.addItem(body);
  }

  @Patch('items/:productId')
  updateItem(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() body: UpdateCartItemDto,
  ) {
    return this.cart.updateItem(productId, body);
  }

  @Delete('items/:productId')
  removeItem(@Param('productId', ParseIntPipe) productId: number) {
    return this.cart.removeItem(productId);
  }
}
