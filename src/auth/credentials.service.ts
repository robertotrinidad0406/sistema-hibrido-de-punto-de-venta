import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './auth.types.js';
import type { RegisterDto } from './dto/register.dto.js';
import {
  hashPassword,
  isBcryptHash,
  MAX_BCRYPT_PASSWORD_BYTES,
  verifyBcryptPassword,
} from './password-hasher.js';
import { SignInAttemptsService } from './sign-in-attempts.service.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInAttempts: SignInAttemptsService,
  ) {}

  async verify(email: string, password: string): Promise<AuthUser> {
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      Buffer.byteLength(password, 'utf8') > 4096
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > 100) {
      throw new UnauthorizedException('Invalid email or password');
    }
    this.signInAttempts.assertCanAttempt(normalizedEmail);

    const found = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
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

    const bcryptHash = found ? isBcryptHash(found.passwordHash) : false;
    const passwordBytes = Buffer.byteLength(password, 'utf8');
    let valid: boolean;
    if (bcryptHash && found) {
      valid =
        passwordBytes <= MAX_BCRYPT_PASSWORD_BYTES &&
        (await verifyBcryptPassword(password, found.passwordHash));
    } else {
      valid = await this.passwordHasher.verify(password, found?.passwordHash);
    }

    if (!valid || !found || !found.isActive) {
      this.signInAttempts.recordFailure(normalizedEmail);
      throw new UnauthorizedException('Invalid email or password');
    }

    this.signInAttempts.recordSuccess(normalizedEmail);

    if (!bcryptHash && passwordBytes <= MAX_BCRYPT_PASSWORD_BYTES) {
      await this.prisma.user.update({
        where: { id: found.id },
        data: { passwordHash: await hashPassword(password) },
      });
    }

    const { passwordHash: _passwordHash, ...user } = found;
    return user;
  }

  async register(input: RegisterDto): Promise<AuthUser> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('El correo electrónico ya está registrado');
    }

    const role = await this.prisma.role.findUnique({
      where: { name: 'Cliente web' },
      select: { id: true, name: true },
    });
    if (!role) {
      throw new ConflictException('El rol de cliente no está configurado');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.prisma.$transaction(async (tx) =>
      tx.user.create({
        data: {
          roleId: role.id,
          name: input.name,
          email: input.email,
          passwordHash,
          customer: {
            create: {
              name: input.name,
              email: input.email,
              phone: input.phone,
            },
          },
        },
        select: {
          id: true,
          roleId: true,
          name: true,
          email: true,
          isActive: true,
        },
      }),
    );

    return { ...user, role };
  }
}
