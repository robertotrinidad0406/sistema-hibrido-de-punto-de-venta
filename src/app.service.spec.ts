import { PrismaService } from './prisma/prisma.service.js';
import { AppService } from './app.service.js';

describe('AppService', () => {
  it('reports liveness without depending on PostgreSQL', () => {
    const service = new AppService({} as PrismaService);

    expect(service.getHealth()).toEqual({ status: 'ok' });
  });

  it('reports readiness only after the database responds', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ '?column?': 1 }]);
    const service = new AppService({
      $queryRaw: queryRaw,
    } as unknown as PrismaService);

    await expect(service.getReadiness()).resolves.toEqual({ status: 'ok' });
    expect(queryRaw).toHaveBeenCalledOnce();
  });

  it('propagates database failures from the readiness check', async () => {
    const databaseError = new Error('Database unavailable');
    const service = new AppService({
      $queryRaw: vi.fn().mockRejectedValue(databaseError),
    } as unknown as PrismaService);

    await expect(service.getReadiness()).rejects.toBe(databaseError);
  });
});
