import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateAddressDto, UpdateAddressDto } from './dto/customer.dto.js';

@Injectable()
export class CustomerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authentication: AuthenticationContext,
  ) {}

  async listAddresses() {
    const customer = await this.getCustomer();
    return this.prisma.address.findMany({
      where: { customerId: customer.id },
      orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
    });
  }

  async createAddress(input: CreateAddressDto) {
    const customer = await this.getCustomer();

    return this.prisma.$transaction(async (tx) => {
      const count = await tx.address.count({
        where: { customerId: customer.id },
      });
      const isDefault = input.isDefault ?? count === 0;

      if (isDefault) {
        await tx.address.updateMany({
          where: { customerId: customer.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          customerId: customer.id,
          street: input.street,
          city: input.city,
          department: input.department,
          reference: input.reference,
          isDefault,
        },
      });
    });
  }

  async updateAddress(addressId: number, input: UpdateAddressDto) {
    const customer = await this.getCustomer();

    return this.prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: { id: addressId, customerId: customer.id },
      });
      if (!address) {
        throw new NotFoundException('Dirección no encontrada');
      }

      if (input.isDefault) {
        await tx.address.updateMany({
          where: { customerId: customer.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id: address.id },
        data: {
          street: input.street,
          city: input.city,
          department: input.department,
          reference: input.reference,
          isDefault: input.isDefault,
        },
      });
    });
  }

  async replaceAddress(addressId: number, input: CreateAddressDto) {
    const customer = await this.getCustomer();

    return this.prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: { id: addressId, customerId: customer.id },
      });
      if (!address) {
        throw new NotFoundException('Dirección no encontrada');
      }

      const isDefault = input.isDefault ?? address.isDefault;
      if (isDefault) {
        await tx.address.updateMany({
          where: { customerId: customer.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id: address.id },
        data: {
          street: input.street,
          city: input.city,
          department: input.department ?? null,
          reference: input.reference ?? null,
          isDefault,
        },
      });
    });
  }

  async deleteAddress(addressId: number) {
    const customer = await this.getCustomer();

    try {
      return await this.prisma.$transaction(async (tx) => {
        const address = await tx.address.findFirst({
          where: { id: addressId, customerId: customer.id },
          select: { id: true, isDefault: true },
        });
        if (!address) {
          throw new NotFoundException('Dirección no encontrada');
        }

        await tx.address.delete({ where: { id: address.id } });

        if (address.isDefault) {
          const replacement = await tx.address.findFirst({
            where: { customerId: customer.id },
            orderBy: { id: 'asc' },
            select: { id: true },
          });
          if (replacement) {
            await tx.address.update({
              where: { id: replacement.id },
              data: { isDefault: true },
            });
          }
        }

        return { deleted: true, id: address.id };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'La dirección no puede eliminarse porque está vinculada a pedidos',
        );
      }
      throw error;
    }
  }

  private async getCustomer() {
    const user = this.authentication.requireUser();
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!customer) {
      throw new NotFoundException(
        'No existe un perfil de cliente para esta cuenta',
      );
    }
    return customer;
  }
}
