import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSaleDto } from './dto/sale.dto.js';

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authentication: AuthenticationContext,
  ) {}

  async createSale(input: CreateSaleDto) {
    const user = this.authentication.requireUser();
    const requestedItems = new Map<number, number>();

    for (const item of input.items) {
      const quantity =
        (requestedItems.get(item.productId) ?? 0) + item.quantity;
      if (quantity > 10000) {
        throw new ConflictException('La cantidad solicitada supera el límite');
      }
      requestedItems.set(item.productId, quantity);
    }

    return this.prisma.$transaction(async (tx) => {
      const register = await tx.cashRegister.findFirst({
        where: { openedBy: user.id, status: 'open' },
        orderBy: { openedAt: 'desc' },
      });
      if (!register) {
        throw new ConflictException('Abre una caja antes de registrar ventas');
      }

      const registerLock = await tx.cashRegister.updateMany({
        where: { id: register.id, openedBy: user.id, status: 'open' },
        data: { status: 'open' },
      });
      if (registerLock.count !== 1) {
        throw new ConflictException('La caja ya fue cerrada');
      }

      if (input.customerId !== undefined) {
        const customer = await tx.customer.findUnique({
          where: { id: input.customerId },
          select: { id: true },
        });
        if (!customer) {
          throw new NotFoundException('Cliente no encontrado');
        }
      }

      const productIds = [...requestedItems.keys()];
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        select: { id: true, cost: true, price: true },
      });
      if (products.length !== productIds.length) {
        throw new NotFoundException('Uno o más productos no están disponibles');
      }
      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );

      const lines: {
        productId: number;
        quantity: number;
        unitPrice: Prisma.Decimal;
        unitCost: Prisma.Decimal;
        subtotal: Prisma.Decimal;
        stockAfter: number;
      }[] = [];

      for (const [productId, quantity] of requestedItems) {
        const changed = await tx.product.updateMany({
          where: {
            id: productId,
            isActive: true,
            stock: { gte: quantity },
          },
          data: { stock: { decrement: quantity } },
        });
        if (changed.count !== 1) {
          throw new ConflictException(
            `Stock insuficiente para el producto ${productId}`,
          );
        }

        const product = productsById.get(productId);
        const updatedProduct = await tx.product.findUnique({
          where: { id: productId },
          select: { stock: true },
        });
        if (!product || !updatedProduct) {
          throw new NotFoundException('Producto no disponible');
        }

        const unitPrice = new Prisma.Decimal(product.price);
        const unitCost = new Prisma.Decimal(product.cost);
        lines.push({
          productId,
          quantity,
          unitPrice,
          unitCost,
          subtotal: unitPrice.mul(quantity),
          stockAfter: updatedProduct.stock,
        });
      }

      const total = lines.reduce(
        (sum, line) => sum.plus(line.subtotal),
        new Prisma.Decimal(0),
      );
      const receiptNumber = `POS-${Date.now()}-${randomUUID().slice(0, 8)}`;
      const sale = await tx.sale.create({
        data: {
          receiptNumber,
          userId: user.id,
          customerId: input.customerId,
          cashRegisterId: register.id,
          paymentMethod: input.paymentMethod,
          total,
          items: {
            create: lines.map((line) => ({
              productId: line.productId,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              unitCost: line.unitCost,
              subtotal: line.subtotal,
            })),
          },
        },
        include: {
          items: {
            select: {
              productId: true,
              quantity: true,
              unitPrice: true,
              unitCost: true,
              subtotal: true,
            },
          },
        },
      });

      for (const line of lines) {
        await tx.inventoryMovement.create({
          data: {
            productId: line.productId,
            userId: user.id,
            type: 'sale',
            quantityChange: -line.quantity,
            stockAfter: line.stockAfter,
            saleId: sale.id,
            notes: `Venta ${sale.receiptNumber}`,
          },
        });
      }

      if (input.paymentMethod === 'cash' && total.gt(0)) {
        await tx.cashMovement.create({
          data: {
            cashRegisterId: register.id,
            userId: user.id,
            saleId: sale.id,
            type: 'sale',
            description: `Venta ${sale.receiptNumber}`,
            amount: total,
          },
        });
      }

      return sale;
    });
  }
}
