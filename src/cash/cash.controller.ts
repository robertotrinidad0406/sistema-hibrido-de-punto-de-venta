import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolePolicy } from '../auth/role.policy.js';
import {
  CloseCashRegisterDto,
  CreateCashMovementDto,
  OpenCashRegisterDto,
} from './cash.dto.js';
import { CashService } from './cash.service.js';

@Controller('cash/register')
@Can(RolePolicy, 'cashier')
export class CashRegisterController {
  constructor(private readonly cash: CashService) {}

  @Post('open')
  open(@Body() body: OpenCashRegisterDto) {
    return this.cash.openRegister(body);
  }

  @Get('current')
  current() {
    return this.cash.getCurrentRegister();
  }

  @Post('movements')
  createMovement(@Body() body: CreateCashMovementDto) {
    return this.cash.createMovement(body);
  }

  @Post('close')
  @HttpCode(200)
  close(@Body() body: CloseCashRegisterDto) {
    return this.cash.closeRegister(body);
  }
}
