import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RolePolicy } from '../auth/role.policy.js';
import { CreateAddressDto, UpdateAddressDto } from './dto/customer.dto.js';
import { CustomerService } from './customer.service.js';

@Controller('customers/me/addresses')
@Can(RolePolicy, 'client')
@ApiTags('Direcciones de clientes')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Falta un token válido.' })
@ApiForbiddenResponse({
  description: 'La cuenta no tiene permisos de cliente.',
})
export class CustomerController {
  constructor(private readonly customers: CustomerService) {}

  @Get()
  @ApiOperation({ summary: 'Listar las direcciones del cliente autenticado' })
  listAddresses() {
    return this.customers.listAddresses();
  }

  @Post()
  @ApiOperation({ summary: 'Crear una dirección de entrega' })
  createAddress(@Body() body: CreateAddressDto) {
    return this.customers.createAddress(body);
  }

  @Patch(':addressId')
  @ApiOperation({ summary: 'Editar parcialmente una dirección' })
  updateAddress(
    @Param('addressId', ParseIntPipe) addressId: number,
    @Body() body: UpdateAddressDto,
  ) {
    return this.customers.updateAddress(addressId, body);
  }

  @Put(':addressId')
  @ApiOperation({ summary: 'Reemplazar una dirección' })
  replaceAddress(
    @Param('addressId', ParseIntPipe) addressId: number,
    @Body() body: CreateAddressDto,
  ) {
    return this.customers.replaceAddress(addressId, body);
  }

  @Delete(':addressId')
  @ApiOperation({ summary: 'Eliminar una dirección no usada en pedidos' })
  deleteAddress(@Param('addressId', ParseIntPipe) addressId: number) {
    return this.customers.deleteAddress(addressId);
  }
}
