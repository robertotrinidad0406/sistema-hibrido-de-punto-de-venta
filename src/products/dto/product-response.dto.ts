import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductCategoryResponseDto } from './category-response.dto.js';

export class ProductResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  category_id!: number;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ nullable: true })
  sku!: string | null;

  @ApiProperty({ type: 'string', example: '699.99' })
  price!: string;

  @ApiProperty()
  stock!: number;

  @ApiProperty()
  is_active!: boolean;

  @ApiProperty({ type: ProductCategoryResponseDto })
  category!: ProductCategoryResponseDto;

  @ApiProperty({ format: 'date-time' })
  created_at!: Date;

  @ApiPropertyOptional({ format: 'date-time', nullable: true })
  updated_at!: Date | null;
}

export class InternalProductResponseDto extends ProductResponseDto {
  @ApiProperty({
    type: 'string',
    example: '659.99',
    description: 'Internal acquisition cost; never included in the public catalog.',
  })
  cost!: string;

  @ApiProperty({ description: 'Internal stock threshold' })
  min_stock!: number;
}
