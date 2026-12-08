import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { Roles } from './roles.js';

describe('AuthService', () => {
  const secret = 'test-secret-with-more-than-thirty-two-characters';
  const password = 'secure-pass-123';
  let prisma: {
    user: { findUnique: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let authService: AuthService;
  let passwordHash: string;

  beforeEach(async () => {
    passwordHash = await bcrypt.hash(password, 4);
    prisma = {
      user: { findUnique: vi.fn() },
      $transaction: vi.fn(),
    };
    authService = new AuthService(
      prisma as unknown as PrismaService,
      new JwtService({ secret, signOptions: { expiresIn: '1h' } }),
    );
  });

  it('creates a linked, active web customer account without approval', async () => {
    const user = { id: 21, name: 'New customer', email: 'new@example.com' };
    const userCreate = vi.fn().mockResolvedValue(user);
    const customerCreate = vi.fn().mockResolvedValue({ id: 31 });
    const transaction = {
      user: { create: userCreate },
      customer: { create: customerCreate },
    };
    prisma.$transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(transaction),
    );

    await expect(
      authService.registerCustomer({
        name: user.name,
        email: user.email,
        password,
      }),
    ).resolves.toEqual(user);

    expect(userCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: user.email,
          is_active: true,
          role: { connect: { name: Roles.CUSTOMER } },
        }),
      }),
    );
    expect(customerCreate).toHaveBeenCalledWith({
      data: { user_id: user.id, name: user.name, email: user.email },
    });
  });

  it.each([Roles.ADMIN, Roles.CASHIER, Roles.CUSTOMER])(
    'issues a verifiable JWT for %s',
    async (role) => {
      prisma.user.findUnique.mockResolvedValue({
        id: 17,
        email: 'user@example.com',
        name: 'Test user',
        password_hash: passwordHash,
        is_active: true,
        role: { name: role },
      });

      const user = await authService.validateUser('USER@example.com', password);
      const response = await authService.login(user);
      const claims = await new JwtService({ secret }).verifyAsync(
        response.access_token,
      );

      expect(response.token_type).toBe('Bearer');
      expect(claims.sub).toBe(17);
      expect(claims.role).toBe(role);
      expect(claims.exp - claims.iat).toBe(3600);
    },
  );

  it('rejects inactive accounts and incorrect passwords', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 17,
      email: 'user@example.com',
      name: 'Test user',
      password_hash: passwordHash,
      is_active: false,
      role: { name: Roles.CUSTOMER },
    });

    await expect(
      authService.validateUser('user@example.com', password),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
