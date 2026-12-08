import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './auth.types.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async verify(email: string, password: string): Promise<AuthUser> {
    const found = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        roleId: true,
        name: true,
        email: true,
        isActive: true,
        passwordHash: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );

    if (!valid || !found || !found.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.prisma.user.update({
        where: { id: found.id },
        data: { passwordHash: await this.passwordHasher.hash(password) },
      });
    }

    const { passwordHash: _passwordHash, ...user } = found;
    return user;
  }
}
