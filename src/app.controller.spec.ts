import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('AppController', () => {
  let appController: AppController;
  const prismaService = {
    product: {
      count: vi.fn().mockResolvedValue(3),
    },
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: prismaService },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });

    it('returns the product count from the database', async () => {
      await expect(appController.getCatalogCount()).resolves.toEqual({
        productCount: 3,
      });
      expect(prismaService.product.count).toHaveBeenCalledOnce();
    });
  });
});
