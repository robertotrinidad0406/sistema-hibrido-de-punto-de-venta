import { Module } from '@nestjs/common';
import { CashRegisterController } from './cash.controller.js';
import { CashService } from './cash.service.js';

@Module({
  controllers: [CashRegisterController],
  providers: [CashService],
})
export class CashModule {}
