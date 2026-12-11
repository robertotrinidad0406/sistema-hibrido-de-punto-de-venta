import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@Controller()
@ApiTags('Sistema')
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Responde con el mensaje básico para comprobar que NestJS está activo.
  @Public()
  @Get()
  @ApiOperation({ summary: 'Comprobar que la API está activa' })
  getHello(): string {
    return this.appService.getHello();
  }

  // Consulta productos para comprobar la conexión con PostgreSQL y Prisma.
  @Public()
  @Get('health/catalog')
  @ApiOperation({ summary: 'Comprobar la conexión y contar productos' })
  getCatalogCount(): Promise<{ productCount: number }> {
    return this.appService.getCatalogCount();
  }
}
