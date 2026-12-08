import { Transform } from 'class-transformer';
import {
  IsIn,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const cashAmountPattern = /^\d{1,10}(\.\d{1,2})?$/;

export class OpenCashRegisterDto {
  @IsString()
  @Matches(cashAmountPattern)
  openingAmount!: string;
}

export class CloseCashRegisterDto {
  @IsString()
  @Matches(cashAmountPattern)
  closingAmount!: string;
}

export class CreateCashMovementDto {
  @IsIn(['deposit', 'withdrawal', 'adjustment'])
  type!: 'deposit' | 'withdrawal' | 'adjustment';

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Matches(/^-?\d{1,10}(\.\d{1,2})?$/)
  amount!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  description!: string;
}
