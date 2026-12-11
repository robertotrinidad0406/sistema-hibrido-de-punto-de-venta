import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { RolePolicy } from './role.policy.js';
import { SignInAttemptsService } from './sign-in-attempts.service.js';

@Module({
  controllers: [AuthController],
  providers: [
    CredentialsService,
    JwtAuthProvider,
    RolePolicy,
    SignInAttemptsService,
  ],
})
export class AuthModule {}
