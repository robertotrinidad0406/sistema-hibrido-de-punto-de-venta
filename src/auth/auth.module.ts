import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { RolePolicy } from './role.policy.js';

@Module({
  controllers: [AuthController],
  providers: [CredentialsService, JwtAuthProvider, RolePolicy],
})
export class AuthModule {}
