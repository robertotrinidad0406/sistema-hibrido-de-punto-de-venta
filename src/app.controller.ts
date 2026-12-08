import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Responde con el mensaje básico para comprobar que NestJS está activo.
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // Consulta productos para comprobar la conexión con PostgreSQL y Prisma.
  @Get('health/catalog')
  getCatalogCount(): Promise<{ productCount: number }> {
    return this.appService.getCatalogCount();
  }
}
