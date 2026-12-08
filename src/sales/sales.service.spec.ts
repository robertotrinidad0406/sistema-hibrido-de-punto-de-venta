import { AuthenticationContext } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { SalesService } from './sales.service.js';

describe('SalesService', () => {
  let service: SalesService;
  const prisma = {
    $transaction: vi.fn(),
  };
  const transaction = {
    cashRegister: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    customer: {
      findUnique: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      findUnique: vi.fn(),
    },
    sale: {
      create: vi.fn(),
    },
    inventoryMovement: {
      create: vi.fn(),
    },
    cashMovement: {
      create: vi.fn(),
    },
  };
  const authentication = {
    requireUser: vi.fn(() => ({ id: 7 })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    );
    transaction.cashRegister.findFirst.mockResolvedValue({
      id: 3,
      openedBy: 7,
      status: 'open',
    });
    transaction.cashRegister.updateMany.mockResolvedValue({ count: 1 });
    transaction.product.findMany.mockResolvedValue([
      {
        id: 11,
        cost: new Prisma.Decimal('3.00'),
        price: new Prisma.Decimal('8.50'),
      },
    ]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthenticationContext, useValue: authentication },
      ],
    }).compile();

    service = module.get(SalesService);
  });

  it('creates a cash sale and an inventory movement in the transaction', async () => {
    transaction.product.updateMany.mockResolvedValue({ count: 1 });
    transaction.product.findUnique.mockResolvedValue({ stock: 4 });
    transaction.sale.create.mockImplementation(({ data }) => ({
      id: 99,
      receiptNumber: data.receiptNumber,
      total: data.total,
      items: data.items.create,
    }));

    const sale = await service.createSale({
      paymentMethod: 'cash',
      items: [{ productId: 11, quantity: 1 }],
    });

    expect(sale.total.toFixed(2)).toBe('8.50');
    expect(transaction.inventoryMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          productId: 11,
          quantityChange: -1,
          stockAfter: 4,
          saleId: 99,
        }),
      }),
    );
    expect(transaction.cashMovement.create).toHaveBeenCalledOnce();
  });

  it('rejects insufficient stock without creating a sale', async () => {
    transaction.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.createSale({
        paymentMethod: 'card',
        items: [{ productId: 11, quantity: 5 }],
      }),
    ).rejects.toMatchObject({ status: 409 });

    expect(transaction.sale.create).not.toHaveBeenCalled();
  });
});
