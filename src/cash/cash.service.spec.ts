import { AuthenticationContext } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CashService } from './cash.service.js';

describe('CashService', () => {
  let service: CashService;
  const prisma = {
    cashRegister: {
      create: vi.fn(),
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const transaction = {
    cashRegister: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    cashMovement: {
      create: vi.fn(),
      aggregate: vi.fn(),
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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CashService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthenticationContext, useValue: authentication },
      ],
    }).compile();

    service = module.get(CashService);
  });

  it('closes the register and reports the cash variance', async () => {
    transaction.cashRegister.findFirst.mockResolvedValue({
      id: 3,
      openedBy: 7,
      openingAmount: new Prisma.Decimal('100.00'),
      status: 'open',
    });
    transaction.cashRegister.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 });
    transaction.cashMovement.aggregate.mockResolvedValue({
      _sum: { amount: new Prisma.Decimal('25.00') },
    });

    await expect(
      service.closeRegister({ closingAmount: '120.00' }),
    ).resolves.toMatchObject({
      expectedAmount: '125.00',
      closingAmount: '120.00',
      variance: '-5.00',
    });
  });

  it('stores withdrawals as negative cash movements', async () => {
    transaction.cashRegister.findFirst.mockResolvedValue({
      id: 3,
      openedBy: 7,
      openingAmount: new Prisma.Decimal('100.00'),
      status: 'open',
    });
    transaction.cashRegister.updateMany.mockResolvedValue({ count: 1 });
    transaction.cashMovement.create.mockImplementation(({ data }) => data);

    const result = await service.createMovement({
      type: 'withdrawal',
      amount: '12.50',
      description: 'Compra de insumos',
    });

    expect(result.amount.toFixed(2)).toBe('-12.50');
  });

  it('rejects a withdrawal greater than the expected cash balance', async () => {
    transaction.cashRegister.findFirst.mockResolvedValue({
      id: 3,
      openedBy: 7,
      openingAmount: new Prisma.Decimal('100.00'),
      status: 'open',
    });
    transaction.cashRegister.updateMany.mockResolvedValue({ count: 1 });
    transaction.cashMovement.aggregate.mockResolvedValue({
      _sum: { amount: new Prisma.Decimal('25.00') },
    });

    await expect(
      service.createMovement({
        type: 'withdrawal',
        amount: '130.00',
        description: 'Retiro excedido',
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect(transaction.cashMovement.create).not.toHaveBeenCalled();
  });
});
