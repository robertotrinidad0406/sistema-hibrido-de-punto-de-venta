import { AuthenticationContext } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CartService } from './cart.service.js';

describe('CartService', () => {
  let service: CartService;
  const prisma = {
    customer: {
      findUnique: vi.fn(),
    },
    cart: {
      findFirst: vi.fn(),
    },
  };
  const authentication = {
    requireUser: vi.fn(() => ({ id: 21 })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.customer.findUnique.mockResolvedValue({
      id: 12,
      name: 'Cliente',
      phone: null,
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthenticationContext, useValue: authentication },
      ],
    }).compile();

    service = module.get(CartService);
  });

  it('returns an empty cart without reserving inventory', async () => {
    prisma.cart.findFirst.mockResolvedValue(null);

    await expect(service.getCart()).resolves.toEqual({
      id: null,
      items: [],
      total: '0.00',
    });
  });

  it('calculates the cart total from current product prices', async () => {
    prisma.cart.findFirst.mockResolvedValue({
      id: 4,
      items: [
        {
          id: 8,
          quantity: 2,
          product: {
            id: 7,
            name: 'Producto',
            sku: 'SKU-7',
            price: new Prisma.Decimal('8.50'),
            stock: 5,
          },
        },
      ],
    });

    await expect(service.getCart()).resolves.toMatchObject({
      id: 4,
      total: '17.00',
      items: [
        expect.objectContaining({
          productId: 7,
          quantity: 2,
          unitPrice: '8.50',
          subtotal: '17.00',
        }),
      ],
    });
  });
});
