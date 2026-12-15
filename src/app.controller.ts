import { Controller, Get, Header } from '@nestjs/common';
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
  @Header('Content-Type', 'text/html; charset=utf-8')
  @ApiOperation({ summary: 'Página de bienvenida con acceso a Swagger' })
  getHello(): string {
    return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Bienvenidos a la Tienda</title>
    <style>
      body { display: grid; min-height: 100vh; place-items: center; margin: 0; font-family: system-ui, sans-serif; background: #f4f6f8; color: #17212b; }
      main { padding: 2rem; text-align: center; }
      a { display: inline-block; margin-top: 1rem; padding: 0.8rem 1.2rem; border-radius: 0.5rem; background: #1769aa; color: white; text-decoration: none; }
      a:hover { background: #12558a; }
    </style>
  </head>
  <body>
    <main>
      <h1>${this.appService.getHello()}</h1>
      <p>Consulta y prueba los endpoints de la API.</p>
      <a href="/docs">Abrir documentación Swagger</a>
    </main>
  </body>
</html>`;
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
