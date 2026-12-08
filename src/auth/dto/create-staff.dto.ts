import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsString, IsByteLength, MaxLength, MinLength } from 'class-validator';
import { Roles } from '../roles.js';

export class CreateStaffDto {
  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'cajero@example.com' })
  @IsEmail()
  @MaxLength(100)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @IsByteLength(8, 72)
  password!: string;

  @ApiProperty({ enum: [Roles.ADMIN, Roles.CASHIER] })
  @IsIn([Roles.ADMIN, Roles.CASHIER])
  role!: typeof Roles.ADMIN | typeof Roles.CASHIER;
}
