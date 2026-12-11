import { PasswordHasher } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CredentialsService } from './credentials.service.js';
import { hashPassword, verifyBcryptPassword } from './password-hasher.js';
import { SignInAttemptsService } from './sign-in-attempts.service.js';

describe('CredentialsService', () => {
  const findUser = vi.fn();
  const updateUser = vi.fn();
  const verifyLegacyPassword = vi.fn();

  const prisma = {
    user: {
      findUnique: findUser,
      update: updateUser,
    },
  } as unknown as PrismaService;
  const passwordHasher = {
    verify: verifyLegacyPassword,
  } as unknown as PasswordHasher;
  const signInAttempts = {
    assertCanAttempt: vi.fn(),
    recordFailure: vi.fn(),
    recordSuccess: vi.fn(),
  } as unknown as SignInAttemptsService;
  const credentials = new CredentialsService(
    prisma,
    passwordHasher,
    signInAttempts,
  );
  const user = {
    id: 1,
    roleId: 2,
    name: 'Cashier',
    email: 'cashier@example.com',
    isActive: true,
    role: { id: 2, name: 'Cajero' },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('authenticates bcrypt hashes without returning the stored hash', async () => {
    findUser.mockResolvedValue({
      ...user,
      passwordHash: await hashPassword('correct-password'),
    });

    await expect(
      credentials.verify(' CASHIER@example.com ', 'correct-password'),
    ).resolves.toEqual(user);
    expect(verifyLegacyPassword).not.toHaveBeenCalled();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('upgrades a valid legacy password hash to bcrypt after sign-in', async () => {
    findUser.mockResolvedValue({ ...user, passwordHash: 'legacy-hash' });
    verifyLegacyPassword.mockResolvedValue(true);
    updateUser.mockResolvedValue({});

    await expect(
      credentials.verify(user.email, 'legacy-password'),
    ).resolves.toEqual(user);

    const updatedHash = updateUser.mock.calls[0][0].data.passwordHash as string;
    expect(await verifyBcryptPassword('legacy-password', updatedHash)).toBe(
      true,
    );
  });

  it('rejects a wrong password for a bcrypt account', async () => {
    findUser.mockResolvedValue({
      ...user,
      passwordHash: await hashPassword('correct-password'),
    });

    await expect(
      credentials.verify(user.email, 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
