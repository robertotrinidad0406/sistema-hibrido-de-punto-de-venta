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
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RolePolicy } from '../auth/role.policy.js';
import { CartItemDto, UpdateCartItemDto } from './dto/cart.dto.js';
import { CartService } from './cart.service.js';

@Controller('cart')
@Can(RolePolicy, 'client')
@ApiTags('Carrito')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Falta un token válido.' })
@ApiForbiddenResponse({
  description: 'La cuenta no tiene permisos de cliente.',
})
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar el carrito activo' })
  getCart() {
    return this.cart.getCart();
  }

  @Post('items')
  @ApiOperation({ summary: 'Agregar un producto al carrito' })
  addItem(@Body() body: CartItemDto) {
    return this.cart.addItem(body);
  }

  @Patch('items/:productId')
  @ApiOperation({ summary: 'Cambiar la cantidad de un producto' })
  updateItem(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() body: UpdateCartItemDto,
  ) {
    return this.cart.updateItem(productId, body);
  }

  @Delete('items/:productId')
  @ApiOperation({ summary: 'Quitar un producto del carrito' })
  removeItem(@Param('productId', ParseIntPipe) productId: number) {
    return this.cart.removeItem(productId);
  }
}
