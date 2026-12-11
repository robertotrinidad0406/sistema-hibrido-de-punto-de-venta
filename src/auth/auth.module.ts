import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { LocalAuthGuard } from './guard/local.auth.guard.js';
import { LocalStrategy } from './local-strategy/local.strategy.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { RolePolicy } from './role.policy.js';
import { SignInAttemptsService } from './sign-in-attempts.service.js';

@Module({
  imports: [PassportModule.register({ session: false })],
  controllers: [AuthController],
  providers: [
    CredentialsService,
    LocalAuthGuard,
    LocalStrategy,
    JwtAuthProvider,
    RolePolicy,
    SignInAttemptsService,
  ],
})
export class AuthModule {}
