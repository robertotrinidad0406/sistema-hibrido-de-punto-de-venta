import { Body, Controller, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RolePolicy } from '../auth/role.policy.js';
import { CreateSaleDto } from './dto/sale.dto.js';
import { SalesService } from './sales.service.js';

@Controller('sales')
@Can(RolePolicy, 'cashier')
@ApiTags('Ventas')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Falta un token válido.' })
@ApiForbiddenResponse({
  description: 'Se requiere perfil de administrador o cajero.',
})
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una venta de mostrador' })
  create(@Body() body: CreateSaleDto) {
    return this.sales.createSale(body);
  }
}
