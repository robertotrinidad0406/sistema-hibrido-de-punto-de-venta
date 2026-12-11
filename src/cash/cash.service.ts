import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CloseCashRegisterDto,
  CreateCashMovementDto,
  OpenCashRegisterDto,
} from './dto/cash.dto.js';

@Injectable()
export class CashService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authentication: AuthenticationContext,
  ) {}

  async openRegister(input: OpenCashRegisterDto) {
    const user = this.authentication.requireUser();

    try {
      const register = await this.prisma.cashRegister.create({
        data: {
          openedBy: user.id,
          openingAmount: input.openingAmount,
        },
      });

      return this.formatRegister(register);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya tienes una caja abierta');
      }
      throw error;
    }
  }

  async getCurrentRegister() {
    const user = this.authentication.requireUser();
    const register = await this.prisma.cashRegister.findFirst({
      where: { openedBy: user.id, status: 'open' },
      orderBy: { openedAt: 'desc' },
    });

    if (!register) {
      throw new NotFoundException('No tienes una caja abierta');
    }

    return this.formatRegister(register);
  }

  async createMovement(input: CreateCashMovementDto) {
    const user = this.authentication.requireUser();
    const amount = new Prisma.Decimal(input.amount);

    if (
      (input.type === 'deposit' || input.type === 'withdrawal') &&
      amount.lte(0)
    ) {
      throw new BadRequestException('El monto debe ser mayor que cero');
    }
    if (input.type === 'adjustment' && amount.isZero()) {
      throw new BadRequestException('El ajuste no puede ser cero');
    }

    const signedAmount =
      input.type === 'withdrawal' ? amount.negated() : amount;

    return this.prisma.$transaction(async (tx) => {
      const register = await this.lockOpenRegister(tx, user.id);
      if (input.type === 'withdrawal') {
        const movements = await tx.cashMovement.aggregate({
          where: { cashRegisterId: register.id },
          _sum: { amount: true },
        });
        const expectedCash = new Prisma.Decimal(register.openingAmount).plus(
          movements._sum.amount ?? 0,
        );
        if (expectedCash.lt(amount)) {
          throw new ConflictException(
            'El retiro supera el efectivo registrado en caja',
          );
        }
      }

      return tx.cashMovement.create({
        data: {
          cashRegisterId: register.id,
          userId: user.id,
          type: input.type,
          description: input.description,
          amount: signedAmount,
        },
        select: {
          id: true,
          type: true,
          description: true,
          amount: true,
          createdAt: true,
        },
      });
    });
  }

  async closeRegister(input: CloseCashRegisterDto) {
    const user = this.authentication.requireUser();

    return this.prisma.$transaction(async (tx) => {
      const register = await this.lockOpenRegister(tx, user.id);
      const movements = await tx.cashMovement.aggregate({
        where: { cashRegisterId: register.id },
        _sum: { amount: true },
      });
      const expectedAmount = new Prisma.Decimal(register.openingAmount).plus(
        movements._sum.amount ?? 0,
      );
      const closingAmount = new Prisma.Decimal(input.closingAmount);
      const variance = closingAmount.minus(expectedAmount);

      const closed = await tx.cashRegister.updateMany({
        where: { id: register.id, openedBy: user.id, status: 'open' },
        data: {
          closedBy: user.id,
          closingAmount,
          status: 'closed',
          closedAt: new Date(),
        },
      });

      if (closed.count !== 1) {
        throw new ConflictException('La caja ya fue cerrada');
      }

      return {
        id: register.id,
        status: 'closed' as const,
        openingAmount: new Prisma.Decimal(register.openingAmount).toFixed(2),
        expectedAmount: expectedAmount.toFixed(2),
        closingAmount: closingAmount.toFixed(2),
        variance: variance.toFixed(2),
      };
    });
  }

  private async lockOpenRegister(tx: Prisma.TransactionClient, userId: number) {
    const register = await tx.cashRegister.findFirst({
      where: { openedBy: userId, status: 'open' },
      orderBy: { openedAt: 'desc' },
    });

    if (!register) {
      throw new ConflictException(
        'Abre una caja antes de realizar esta acción',
      );
    }

    const locked = await tx.cashRegister.updateMany({
      where: { id: register.id, openedBy: userId, status: 'open' },
      data: { status: 'open' },
    });

    if (locked.count !== 1) {
      throw new ConflictException('La caja ya fue cerrada');
    }

    return register;
  }

  private formatRegister<T extends { openingAmount: Prisma.Decimal }>(
    register: T,
  ) {
    return {
      ...register,
      openingAmount: register.openingAmount.toFixed(2),
    };
  }
}
