import { AuthenticationContext } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogService } from './catalog.service.js';

describe('CatalogService', () => {
  let service: CatalogService;
  const prisma = {
    category: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const authentication = {
    requireUser: vi.fn(() => ({ id: 1 })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthenticationContext, useValue: authentication },
      ],
    }).compile();

    service = module.get(CatalogService);
  });

  it('lists active categories only', async () => {
    prisma.category.findMany.mockResolvedValue([
      { id: 1, name: 'Bebidas', description: null },
    ]);

    await expect(service.findActiveCategories()).resolves.toEqual([
      { id: 1, name: 'Bebidas', description: null },
    ]);
  });

  it('rejects a category id that does not exist', async () => {
    prisma.category.findUnique.mockResolvedValue(null);

    await expect(
      service.createProduct({
        categoryId: 999,
        name: 'Producto',
        cost: '5.00',
        price: '10.00',
        stock: 0,
        minStock: 0,
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('formats available product prices with two decimals', async () => {
    prisma.product.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Agua',
        description: null,
        sku: 'AGUA-1',
        price: { toFixed: () => '10.00' },
        stock: 5,
        category: { id: 1, name: 'Bebidas', description: null },
      },
    ]);

    await expect(service.findAvailableProducts()).resolves.toEqual([
      expect.objectContaining({ price: '10.00', stock: 5 }),
    ]);
  });
});
