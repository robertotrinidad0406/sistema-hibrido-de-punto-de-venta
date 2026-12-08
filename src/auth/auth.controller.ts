import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  CurrentUser,
  Public,
  TokenService,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { CredentialsService } from './credentials.service.js';
import type { AuthUser } from './auth.types.js';

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(100),
  password: z.string().min(1).max(4096),
});

type SignInBody = z.infer<typeof signInSchema>;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: signInSchema }) body: SignInBody) {
    const user = await this.credentials.verify(body.email, body.password);
    return this.tokens.issue(String(user.id), { method: 'password' });
  }

  @Can.Anyone()
  @Get('me')
  me(@CurrentUser() user: AuthUser | null) {
    return user;
  }
}
