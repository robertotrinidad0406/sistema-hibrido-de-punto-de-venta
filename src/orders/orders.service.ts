import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CartService } from '../cart/cart.service.js';
import type { CheckoutDto } from './dto/orders.dto.js';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cart: CartService,
    private readonly authentication: AuthenticationContext,
  ) {}

  async checkout(input: CheckoutDto) {
    const customer = await this.cart.getCustomer();
    const user = this.authentication.requireUser();

    return this.prisma.$transaction(async (tx) => {
      await this.cart.lockCustomer(tx, customer.id);

      const activeCart = await tx.cart.findFirst({
        where: { customerId: customer.id, status: 'active' },
        include: {
          items: {
            orderBy: { productId: 'asc' },
            select: { productId: true, quantity: true },
          },
        },
      });
      if (!activeCart || activeCart.items.length === 0) {
        throw new ConflictException('El carrito está vacío');
      }

      const address = await tx.address.findFirst({
        where: { id: input.addressId, customerId: customer.id },
        select: {
          id: true,
          street: true,
          city: true,
          department: true,
          reference: true,
        },
      });
      if (!address) {
        throw new NotFoundException(
          'Dirección no encontrada para este cliente',
        );
      }

      const productIds = activeCart.items.map((item) => item.productId);
      await tx.$queryRaw<Array<{ id: number }>>`
        SELECT id FROM products
        WHERE id IN (${Prisma.join(productIds)})
        ORDER BY id
        FOR UPDATE
      `;

      const products = await tx.product.findMany({
        where: {
          id: { in: productIds },
          isActive: true,
          category: { isActive: true },
        },
        select: {
          id: true,
          name: true,
          cost: true,
          price: true,
          stock: true,
        },
      });
      if (products.length !== productIds.length) {
        throw new ConflictException(
          'Uno o más productos dejaron de estar disponibles',
        );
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

      for (const cartItem of activeCart.items) {
        const product = productsById.get(cartItem.productId);
        if (!product || product.stock < cartItem.quantity) {
          throw new ConflictException(
            `Stock insuficiente para el producto ${cartItem.productId}`,
          );
        }

        const changed = await tx.product.updateMany({
          where: {
            id: product.id,
            isActive: true,
            stock: { gte: cartItem.quantity },
          },
          data: { stock: { decrement: cartItem.quantity } },
        });
        if (changed.count !== 1) {
          throw new ConflictException(
            `Stock insuficiente para el producto ${cartItem.productId}`,
          );
        }

        const unitPrice = new Prisma.Decimal(product.price);
        const unitCost = new Prisma.Decimal(product.cost);
        lines.push({
          productId: product.id,
          quantity: cartItem.quantity,
          unitPrice,
          unitCost,
          subtotal: unitPrice.mul(cartItem.quantity),
          stockAfter: product.stock - cartItem.quantity,
        });
      }

      const total = lines.reduce(
        (sum, line) => sum.plus(line.subtotal),
        new Prisma.Decimal(0),
      );
      const order = await tx.order.create({
        data: {
          customerId: customer.id,
          addressId: address.id,
          recordedBy: user.id,
          channel: 'ecommerce',
          status: 'pending',
          paymentMethod: input.paymentMethod,
          total,
          recipientName: customer.name,
          recipientPhone: customer.phone,
          deliveryStreet: address.street,
          deliveryCity: address.city,
          deliveryDepartment: address.department,
          deliveryReference: address.reference,
          notes: input.notes,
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
        select: {
          id: true,
          channel: true,
          status: true,
          paymentMethod: true,
          total: true,
          recipientName: true,
          recipientPhone: true,
          deliveryStreet: true,
          deliveryCity: true,
          deliveryDepartment: true,
          deliveryReference: true,
          notes: true,
          createdAt: true,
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

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          previousStatus: null,
          newStatus: 'pending',
          changedBy: user.id,
          notes: 'Pedido creado desde el checkout.',
        },
      });

      for (const line of lines) {
        await tx.inventoryMovement.create({
          data: {
            productId: line.productId,
            userId: user.id,
            type: 'order',
            quantityChange: -line.quantity,
            stockAfter: line.stockAfter,
            orderId: order.id,
            notes: `Pedido ${order.id}`,
          },
        });
      }

      await tx.cart.update({
        where: { id: activeCart.id },
        data: { status: 'converted' },
      });

      return {
        ...order,
        total: order.total.toFixed(2),
        items: order.items.map((item) => ({
          ...item,
          unitPrice: item.unitPrice.toFixed(2),
          unitCost: item.unitCost.toFixed(2),
          subtotal: item.subtotal.toFixed(2),
        })),
      };
    });
  }

  async findMine() {
    const customer = await this.cart.getCustomer();
    const orders = await this.prisma.order.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        channel: true,
        status: true,
        paymentMethod: true,
        total: true,
        deliveryStreet: true,
        deliveryCity: true,
        createdAt: true,
        items: {
          select: {
            productId: true,
            quantity: true,
            unitPrice: true,
            subtotal: true,
          },
        },
      },
    });

    return orders.map((order) => ({
      ...order,
      total: order.total.toFixed(2),
      items: order.items.map((item) => ({
        ...item,
        unitPrice: item.unitPrice.toFixed(2),
        subtotal: item.subtotal.toFixed(2),
      })),
    }));
  }

  async cancel(orderId: number) {
    const customer = await this.cart.getCustomer();
    const user = this.authentication.requireUser();

    return this.prisma.$transaction(async (tx) => {
      await this.cart.lockCustomer(tx, customer.id);

      const order = await tx.order.findFirst({
        where: { id: orderId, customerId: customer.id },
        select: {
          id: true,
          status: true,
          items: {
            orderBy: { productId: 'asc' },
            select: { productId: true, quantity: true },
          },
        },
      });
      if (!order) {
        throw new NotFoundException('Pedido no encontrado');
      }
      if (order.status !== 'pending') {
        throw new ConflictException(
          'Solo se pueden cancelar pedidos pendientes',
        );
      }

      const updated = await tx.order.updateMany({
        where: {
          id: order.id,
          customerId: customer.id,
          status: 'pending',
        },
        data: { status: 'cancelled' },
      });
      if (updated.count !== 1) {
        throw new ConflictException('El pedido ya fue actualizado');
      }

      for (const item of order.items) {
        const product = await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
          select: { stock: true },
        });

        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            userId: user.id,
            type: 'order',
            quantityChange: item.quantity,
            stockAfter: product.stock,
            orderId: order.id,
            notes: `Devolución de stock por cancelación del pedido ${order.id}.`,
          },
        });
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          previousStatus: 'pending',
          newStatus: 'cancelled',
          changedBy: user.id,
          notes: 'Pedido cancelado por el cliente; stock devuelto.',
        },
      });

      return { id: order.id, status: 'cancelled' as const };
    });
  }
}
