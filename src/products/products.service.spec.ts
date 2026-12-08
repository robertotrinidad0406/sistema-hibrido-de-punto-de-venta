import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductsService } from './products.service.js';

describe('ProductsService', () => {
  it('filters the public catalog without selecting internal cost or stock threshold', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const service = new ProductsService({
      product: { findMany },
    } as unknown as PrismaService);

    await service.listProducts(4);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { is_active: true, category_id: 4 },
      }),
    );
    const { select } = findMany.mock.calls[0][0];
    expect(select.cost).toBeUndefined();
    expect(select.min_stock).toBeUndefined();
  });

  it('selects cost and stock threshold only for the internal catalog', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const service = new ProductsService({
      product: { findMany },
    } as unknown as PrismaService);

    await service.listInternalProducts();

    const { select } = findMany.mock.calls[0][0];
    expect(select.cost).toBe(true);
    expect(select.min_stock).toBe(true);
  });
});
