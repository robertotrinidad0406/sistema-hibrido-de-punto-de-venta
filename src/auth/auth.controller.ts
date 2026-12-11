import {
  Controller,
  Body,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CredentialsService } from './credentials.service.js';
import type { AuthUser } from './auth.types.js';
import { LocalAuthGuard } from './guard/local.auth.guard.js';
import { RegisterDto } from './dto/register.dto.js';
import { SignInDto } from './dto/sign-in.dto.js';

type AuthenticatedRequest = Request & { user: AuthUser };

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
  @UseGuards(LocalAuthGuard)
  @ApiBody({ type: SignInDto })
  @ApiOperation({ summary: 'Iniciar sesión y obtener un token de acceso' })
  @ApiResponse({ status: 200, description: 'Inicio de sesión correcto.' })
  @ApiUnauthorizedResponse({ description: 'Correo o contraseña incorrectos.' })
  @ApiTooManyRequestsResponse({
    description:
      'Cinco fallos consecutivos bloquean el acceso por 30 segundos.',
  })
  async signIn(@Req() request: AuthenticatedRequest) {
    return this.tokens.issue(String(request.user.id), { method: 'password' });
  }

  @Public()
  @Post('sign-up')
  @ApiBody({ type: RegisterDto })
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
