import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './auth.types.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly prisma: PrismaService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  protected async validate(claims: JwtClaims): Promise<AuthUser | null> {
    const userId = Number(claims.sub);
    if (!Number.isInteger(userId)) {
      return null;
    }

    return this.prisma.user.findFirst({
      where: { id: userId, isActive: true },
      select: {
        id: true,
        roleId: true,
        name: true,
        email: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }
}
