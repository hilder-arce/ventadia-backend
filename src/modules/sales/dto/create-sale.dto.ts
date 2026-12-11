import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsMongoId, Min, ValidateNested } from 'class-validator';

export class CreateSaleItemDto {
  @IsMongoId({ message: 'productId no es un ObjectId válido' })
  productId!: string;

  @IsInt()
  @Min(1, { message: 'La cantidad debe ser mayor a 0' })
  quantity!: number;
}

export class CreateSaleDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'La venta debe tener al menos 1 producto' })
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items!: CreateSaleItemDto[];
  // Nota: el cliente SOLO envía productId + quantity.
  // El precio y el nombre se toman de la BD, nunca del cliente.
}
