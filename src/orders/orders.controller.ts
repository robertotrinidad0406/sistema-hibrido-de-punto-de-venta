import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolePolicy } from '../auth/role.policy.js';
import { CheckoutDto } from './orders.dto.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@Can(RolePolicy, 'client')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('checkout')
  checkout(@Body() body: CheckoutDto) {
    return this.orders.checkout(body);
  }

  @Get('mine')
  findMine() {
    return this.orders.findMine();
  }

  @Post(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.orders.cancel(id);
  }
}
