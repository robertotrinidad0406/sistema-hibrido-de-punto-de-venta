import { Body, Controller, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolePolicy } from '../auth/role.policy.js';
import { CreateSaleDto } from './sale.dto.js';
import { SalesService } from './sales.service.js';

@Controller('sales')
@Can(RolePolicy, 'cashier')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  create(@Body() body: CreateSaleDto) {
    return this.sales.createSale(body);
  }
}
