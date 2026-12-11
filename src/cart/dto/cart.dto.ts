import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

function toInteger(value: unknown): unknown {
  if (typeof value !== 'string' || value.trim() === '') {
    return value;
  }
  return Number(value);
}

export class CartItemDto {
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(1)
  productId!: number;

  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(1)
  @Max(10000)
  quantity!: number;
}

export class UpdateCartItemDto {
  @Transform(({ value }) => toInteger(value))
  @IsInt()
  @Min(1)
  @Max(10000)
  quantity!: number;
}
