import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Roles, type RoleName } from './roles.js';
import type { AuthenticatedUser } from './types/authenticated-user.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { CreateStaffDto } from './dto/create-staff.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async registerCustomer(input: RegisterDto): Promise<{ id: number; name: string; email: string }> {
    const email = input.email.toLowerCase();
    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const user = await transaction.user.create({
          data: {
            name: input.name,
            email,
            password_hash: passwordHash,
            is_active: true,
            role: { connect: { name: Roles.CUSTOMER } },
          },
          select: { id: true, name: true, email: true },
        });
        await transaction.customer.create({
          data: {
            user_id: user.id,
            name: user.name,
            email: user.email,
          },
        });
        return user;
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  async createStaff(input: CreateStaffDto): Promise<{ id: number; name: string; email: string; role: RoleName }> {
    const passwordHash = await bcrypt.hash(input.password, 12);
    try {
      const user = await this.prisma.user.create({
        data: {
          name: input.name,
          email: input.email.toLowerCase(),
          password_hash: passwordHash,
          is_active: true,
          role: { connect: { name: input.role } },
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: { select: { name: true } },
        },
      });
      return { ...user, role: user.role.name as RoleName };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  async validateUser(email: string, password: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { role: true },
    });
    if (
      !user ||
      !user.is_active ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name as RoleName,
    };
  }

  async login(user: AuthenticatedUser): Promise<{
    access_token: string;
    token_type: 'Bearer';
    expires_in: number;
    user: AuthenticatedUser;
  }> {
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 3600,
      user,
    };
  }

  async findActiveUser(id: number): Promise<AuthenticatedUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user || !user.is_active) {
      return null;
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name as RoleName,
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
