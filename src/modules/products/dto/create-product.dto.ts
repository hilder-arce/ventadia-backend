import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe tener como máximo 2 decimales' })
  @IsPositive({ message: 'El precio debe ser mayor a 0' })
  price!: number;

  @IsInt()
  @Min(0, { message: 'El stock no puede ser negativo' })
  stock!: number;
}
