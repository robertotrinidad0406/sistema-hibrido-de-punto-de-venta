import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

function toInteger(value: unknown): unknown {
  if (typeof value !== 'string' || value.trim() === '') {
    return value;
  }
  return Number(value);
}

export class CreateProductDto {
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(1)
  categoryId!: number;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  description?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  sku?: string | null;

  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  @MaxLength(15)
  cost!: string;

  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  @MaxLength(15)
  price!: string;

  @IsOptional()
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(0)
  stock?: number;

  @IsOptional()
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProductDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(1)
  categoryId?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  description?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  sku?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  @MaxLength(15)
  cost?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  @MaxLength(15)
  price?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(0)
  stock?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(0)
  minStock?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
