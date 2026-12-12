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

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Comprobar que el proceso HTTP está activo' })
  getHealth(): { status: 'ok' } {
    return this.appService.getHealth();
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Comprobar que la API puede acceder a PostgreSQL' })
  getReadiness(): Promise<{ status: 'ok' }> {
    return this.appService.getReadiness();
  }

  // Consulta productos para comprobar la conexión con PostgreSQL y Prisma.
  @Public()
  @Get('health/catalog')
  @ApiOperation({ summary: 'Comprobar la conexión y contar productos' })
  getCatalogCount(): Promise<{ productCount: number }> {
    return this.appService.getCatalogCount();
  }
}
