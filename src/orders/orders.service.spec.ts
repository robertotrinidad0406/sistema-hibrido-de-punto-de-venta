import { AuthenticationContext } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { CartService } from '../cart/cart.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrdersService } from './orders.service.js';

describe('OrdersService', () => {
  let service: OrdersService;
  const prisma = {
    $transaction: vi.fn(),
    order: {
      findMany: vi.fn(),
    },
  };
  const cartService = {
    getCustomer: vi.fn(),
    lockCustomer: vi.fn(),
  };
  const transaction = {
    cart: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    address: {
      findFirst: vi.fn(),
    },
    $queryRaw: vi.fn(),
    product: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    order: {
      create: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    inventoryMovement: {
      create: vi.fn(),
    },
  };
  const authentication = {
    requireUser: vi.fn(() => ({ id: 21 })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    cartService.getCustomer.mockResolvedValue({
      id: 12,
      name: 'Cliente',
      phone: '5551234',
    });
    cartService.lockCustomer.mockResolvedValue(undefined);
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: prisma },
        { provide: CartService, useValue: cartService },
        { provide: AuthenticationContext, useValue: authentication },
      ],
    }).compile();

    service = module.get(OrdersService);
  });

  it('creates an order, reduces stock and converts the cart atomically', async () => {
    transaction.cart.findFirst.mockResolvedValue({
      id: 4,
      items: [{ productId: 7, quantity: 2 }],
    });
    transaction.address.findFirst.mockResolvedValue({
      id: 9,
      street: 'Calle 1',
      city: 'Ciudad',
      department: null,
      reference: null,
    });
    transaction.$queryRaw.mockResolvedValue([{ id: 7 }]);
    transaction.product.findMany.mockResolvedValue([
      {
        id: 7,
        name: 'Producto',
        cost: new Prisma.Decimal('3.00'),
        price: new Prisma.Decimal('8.50'),
        stock: 5,
      },
    ]);
    transaction.product.updateMany.mockResolvedValue({ count: 1 });
    transaction.order.create.mockImplementation(({ data }) => ({
      id: 31,
      channel: data.channel,
      status: data.status,
      paymentMethod: data.paymentMethod ?? null,
      total: data.total,
      recipientName: data.recipientName,
      recipientPhone: data.recipientPhone,
      deliveryStreet: data.deliveryStreet,
      deliveryCity: data.deliveryCity,
      deliveryDepartment: data.deliveryDepartment,
      deliveryReference: data.deliveryReference,
      notes: data.notes ?? null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      items: data.items.create,
    }));

    const result = await service.checkout({ addressId: 9 });

    expect(result.total).toBe('17.00');
    expect(transaction.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 7, isActive: true, stock: { gte: 2 } },
        data: { stock: { decrement: 2 } },
      }),
    );
    expect(transaction.inventoryMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          productId: 7,
          quantityChange: -2,
          stockAfter: 3,
          orderId: 31,
        }),
      }),
    );
    expect(transaction.cart.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { status: 'converted' },
    });
  });

  it('rejects an address that does not belong to the customer', async () => {
    transaction.cart.findFirst.mockResolvedValue({
      id: 4,
      items: [{ productId: 7, quantity: 1 }],
    });
    transaction.address.findFirst.mockResolvedValue(null);

    await expect(service.checkout({ addressId: 99 })).rejects.toMatchObject({
      status: 404,
    });
    expect(transaction.order.create).not.toHaveBeenCalled();
  });

  it('cancels a pending order and returns its stock once', async () => {
    transaction.order.findFirst.mockResolvedValue({
      id: 31,
      status: 'pending',
      items: [{ productId: 7, quantity: 2 }],
    });
    transaction.order.updateMany.mockResolvedValue({ count: 1 });
    transaction.product.update.mockResolvedValue({ stock: 7 });

    await expect(service.cancel(31)).resolves.toEqual({
      id: 31,
      status: 'cancelled',
    });
    expect(transaction.product.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { stock: { increment: 2 } },
      select: { stock: true },
    });
    expect(transaction.inventoryMovement.create).toHaveBeenCalledOnce();
  });

  it('does not restore stock again for an already cancelled order', async () => {
    transaction.order.findFirst.mockResolvedValue({
      id: 31,
      status: 'cancelled',
      items: [{ productId: 7, quantity: 2 }],
    });

    await expect(service.cancel(31)).rejects.toMatchObject({ status: 409 });
    expect(transaction.product.update).not.toHaveBeenCalled();
  });
});
