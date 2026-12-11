import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';

import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { CashModule } from './cash/cash.module.js';
import { SalesModule } from './sales/sales.module.js';
import { CartModule } from './cart/cart.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { CustomersModule } from './customers/customers.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthenticationModule.forRoot({
      accessToken: {
        key: process.env.JWT_SECRET!,
        ttl: '15m',
        issuer: 'pos-api',
        audience: 'pos-client',
      },
      refreshToken: false,
    }),
    AuthorizationModule.forRoot(),
    AuthModule,
    CatalogModule,
    CashModule,
    SalesModule,
    CartModule,
    OrdersModule,
    CustomersModule,
  ],

import { CatalogModule } from './catalog/catalog.module.js';

@Module({
  imports: [PrismaModule, CatalogModule],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
