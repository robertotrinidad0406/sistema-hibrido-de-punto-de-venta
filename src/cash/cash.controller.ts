import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RolePolicy } from '../auth/role.policy.js';
import {
  CloseCashRegisterDto,
  CreateCashMovementDto,
  OpenCashRegisterDto,
} from './dto/cash.dto.js';
import { CashService } from './cash.service.js';

@Controller('cash/register')
@Can(RolePolicy, 'cashier')
@ApiTags('Caja')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Falta un token válido.' })
@ApiForbiddenResponse({
  description: 'Se requiere perfil de administrador o cajero.',
})
export class CashRegisterController {
  constructor(private readonly cash: CashService) {}

  @Post('open')
  @ApiOperation({ summary: 'Abrir la caja del usuario autenticado' })
  open(@Body() body: OpenCashRegisterDto) {
    return this.cash.openRegister(body);
  }

  @Get('current')
  @ApiOperation({ summary: 'Consultar la caja abierta actual' })
  current() {
    return this.cash.getCurrentRegister();
  }

  @Post('movements')
  @ApiOperation({ summary: 'Registrar un movimiento de caja' })
  createMovement(@Body() body: CreateCashMovementDto) {
    return this.cash.createMovement(body);
  }

  @Post('close')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cerrar la caja y calcular diferencias' })
  close(@Body() body: CloseCashRegisterDto) {
    return this.cash.closeRegister(body);
  }
}
