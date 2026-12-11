import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { Prisma, type Prisma as PrismaTypes } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CartItemDto, UpdateCartItemDto } from './dto/cart.dto.js';

type CartTransaction = PrismaTypes.TransactionClient;

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authentication: AuthenticationContext,
  ) {}

  async getCart() {
    const customer = await this.getCustomer();
    const cart = await this.prisma.cart.findFirst({
      where: { customerId: customer.id, status: 'active' },
      include: {
        items: {
          orderBy: { id: 'asc' },
          select: {
            id: true,
            quantity: true,
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                price: true,
                stock: true,
              },
            },
          },
        },
      },
    });

    return this.formatCart(cart);
  }

  async addItem(input: CartItemDto) {
    const customer = await this.getCustomer();

    await this.prisma.$transaction(async (tx) => {
      await this.lockCustomer(tx, customer.id);
      const product = await tx.product.findFirst({
        where: {
          id: input.productId,
          isActive: true,
          stock: { gt: 0 },
          category: { isActive: true },
        },
        select: { id: true, stock: true },
      });

      if (!product) {
        throw new NotFoundException('Producto no disponible');
      }

      const cart = await this.findOrCreateCart(tx, customer.id);
      const existing = await tx.cartItem.findUnique({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId: product.id,
          },
        },
        select: { id: true, quantity: true },
      });
      const quantity = (existing?.quantity ?? 0) + input.quantity;

      if (quantity > product.stock) {
        throw new ConflictException(
          'La cantidad solicitada supera el stock disponible',
        );
      }

      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            productId: product.id,
            quantity,
          },
        });
      }
    });

    return this.getCart();
  }

  async updateItem(productId: number, input: UpdateCartItemDto) {
    const customer = await this.getCustomer();

    await this.prisma.$transaction(async (tx) => {
      await this.lockCustomer(tx, customer.id);
      const cart = await tx.cart.findFirst({
        where: { customerId: customer.id, status: 'active' },
        select: { id: true },
      });
      if (!cart) {
        throw new NotFoundException('No hay un carrito activo');
      }

      const product = await tx.product.findFirst({
        where: {
          id: productId,
          isActive: true,
          stock: { gt: 0 },
          category: { isActive: true },
        },
        select: { stock: true },
      });
      if (!product) {
        throw new NotFoundException('Producto no disponible');
      }
      if (input.quantity > product.stock) {
        throw new ConflictException(
          'La cantidad solicitada supera el stock disponible',
        );
      }

      const result = await tx.cartItem.updateMany({
        where: { cartId: cart.id, productId },
        data: { quantity: input.quantity },
      });
      if (result.count !== 1) {
        throw new NotFoundException('El producto no está en el carrito');
      }
    });

    return this.getCart();
  }

  async removeItem(productId: number) {
    const customer = await this.getCustomer();

    await this.prisma.$transaction(async (tx) => {
      await this.lockCustomer(tx, customer.id);
      const cart = await tx.cart.findFirst({
        where: { customerId: customer.id, status: 'active' },
        select: { id: true },
      });
      if (!cart) {
        throw new NotFoundException('No hay un carrito activo');
      }

      const result = await tx.cartItem.deleteMany({
        where: { cartId: cart.id, productId },
      });
      if (result.count !== 1) {
        throw new NotFoundException('El producto no está en el carrito');
      }
    });

    return this.getCart();
  }

  async getCustomer() {
    const user = this.authentication.requireUser();
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        name: true,
        phone: true,
      },
    });

    if (!customer) {
      throw new NotFoundException(
        'No existe un perfil de cliente para esta cuenta',
      );
    }

    return customer;
  }

  async findOrCreateCart(tx: CartTransaction, customerId: number) {
    const current = await tx.cart.findFirst({
      where: { customerId, status: 'active' },
      select: { id: true },
    });

    if (current) {
      return current;
    }

    return tx.cart.create({
      data: { customerId },
      select: { id: true },
    });
  }

  async lockCustomer(tx: CartTransaction, customerId: number): Promise<void> {
    const locked = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM customers WHERE id = ${customerId} FOR UPDATE
    `;

    if (locked.length !== 1) {
      throw new NotFoundException('Cliente no encontrado');
    }
  }

  private formatCart(
    cart: {
      id: number;
      items: {
        id: number;
        quantity: number;
        product: {
          id: number;
          name: string;
          sku: string | null;
          price: Prisma.Decimal;
          stock: number;
        };
      }[];
    } | null,
  ) {
    if (!cart) {
      return { id: null, items: [], total: '0.00' };
    }

    const items = cart.items.map((item) => {
      const subtotal = item.product.price.mul(item.quantity);
      return {
        id: item.id,
        productId: item.product.id,
        name: item.product.name,
        sku: item.product.sku,
        unitPrice: item.product.price.toFixed(2),
        quantity: item.quantity,
        stock: item.product.stock,
        subtotal: subtotal.toFixed(2),
      };
    });
    const total = items.reduce(
      (sum, item) => sum.plus(item.subtotal),
      new Prisma.Decimal(0),
    );

    return { id: cart.id, items, total: total.toFixed(2) };
  }
}
