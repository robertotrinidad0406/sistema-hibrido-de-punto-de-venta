import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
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
import { CheckoutDto } from './dto/orders.dto.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@Can(RolePolicy, 'client')
@ApiTags('Pedidos')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Falta un token válido.' })
@ApiForbiddenResponse({
  description: 'La cuenta no tiene permisos de cliente.',
})
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('checkout')
  @ApiOperation({ summary: 'Confirmar el carrito y crear un pedido pendiente' })
  checkout(@Body() body: CheckoutDto) {
    return this.orders.checkout(body);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Listar los pedidos del cliente autenticado' })
  findMine() {
    return this.orders.findMine();
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancelar un pedido pendiente' })
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.orders.cancel(id);
  }
}
