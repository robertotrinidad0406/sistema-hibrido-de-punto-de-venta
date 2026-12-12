import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  // Devuelve una respuesta sin dependencias para comprobar el servidor HTTP.
  getHello(): string {
    return 'Bienvenidos a la Tienda';
  }

  getHealth(): { status: 'ok' } {
    return { status: 'ok' };
  }

  async getReadiness(): Promise<{ status: 'ok' }> {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }

  // Devuelve el número de productos almacenados para verificar el acceso al catálogo.
  async getCatalogCount(): Promise<{ productCount: number }> {
    const productCount = await this.prisma.product.count();
    return { productCount };
  }
}
