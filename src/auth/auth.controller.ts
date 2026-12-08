import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  CurrentUser,
  Public,
  TokenService,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { CredentialsService } from './credentials.service.js';
import type { AuthUser } from './auth.types.js';
import { SignInDto } from './sign-in.dto.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() body: SignInDto) {
    const user = await this.credentials.verify(body.email, body.password);
    return this.tokens.issue(String(user.id), { method: 'password' });
  }

  @Can.Anyone()
  @Get('me')
  me(@CurrentUser() user: AuthUser | null) {
    return user;
  }
}
