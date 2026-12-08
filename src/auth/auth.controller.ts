import {
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { CreateStaffDto } from './dto/create-staff.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import {
  LoginResponseDto,
  RegisterResponseDto,
  StaffResponseDto,
} from './dto/auth-response.dto.js';
import { Roles } from './decorators/roles.decorator.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { LocalAuthGuard } from './guards/local-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import type { AuthenticatedUser } from './types/authenticated-user.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiCreatedResponse({
    description: 'Customer account created and active',
    type: RegisterResponseDto,
  })
  register(@Body() input: RegisterDto) {
    return this.authService.registerCustomer(input);
  }

  @Post('login')
  @UseGuards(LocalAuthGuard)
  @ApiOkResponse({
    description: 'Bearer JWT and authenticated user',
    type: LoginResponseDto,
  })
  login(@Req() request: Request & { user: AuthenticatedUser }, @Body() _body: LoginDto) {
    return this.authService.login(request.user);
  }

  @Post('staff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  @ApiBearerAuth()
  @ApiCreatedResponse({
    description: 'Administrator or cashier account created',
    type: StaffResponseDto,
  })
  createStaff(@Body() input: CreateStaffDto) {
    return this.authService.createStaff(input);
  }
}
