import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  CurrentUser,
  Public,
  TokenService,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CredentialsService } from './credentials.service.js';
import type { AuthUser } from './auth.types.js';
import { SignInDto } from './sign-in.dto.js';
import { RegisterDto } from './register.dto.js';

@Controller('auth')
@ApiTags('Autenticación')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar sesión y obtener un token de acceso' })
  @ApiResponse({ status: 200, description: 'Inicio de sesión correcto.' })
  @ApiUnauthorizedResponse({ description: 'Correo o contraseña incorrectos.' })
  @ApiTooManyRequestsResponse({
    description: 'Cinco fallos consecutivos bloquean el acceso por 30 segundos.',
  })
  async signIn(@Body() body: SignInDto) {
    const user = await this.credentials.verify(body.email, body.password);
    return this.tokens.issue(String(user.id), { method: 'password' });
  }

  @Public()
  @Post('sign-up')
  @ApiOperation({ summary: 'Registrar una cuenta de cliente' })
  @ApiCreatedResponse({ description: 'Cuenta creada y token emitido.' })
  @ApiConflictResponse({ description: 'El correo ya está registrado.' })
  async signUp(@Body() body: RegisterDto) {
    const user = await this.credentials.register(body);
    return this.tokens.issue(String(user.id), { method: 'password' });
  }

  @Can.Anyone()
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar el usuario autenticado' })
  @ApiUnauthorizedResponse({ description: 'Falta un token válido.' })
  me(@CurrentUser() user: AuthUser | null) {
    return user;
  }
}
