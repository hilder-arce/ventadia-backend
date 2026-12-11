import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductSchema, ProductSchemaFactory } from '../products/infrastructure/product.schema';
import { SaleSchema, SaleSchemaFactory } from './infrastructure/sale.schema';
import { SaleRepository } from './infrastructure/sale.repository';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SaleSchema.name, schema: SaleSchemaFactory },
      { name: ProductSchema.name, schema: ProductSchemaFactory },
    ]),
  ],
  controllers: [SalesController],
  providers: [SalesService, SaleRepository],
  exports: [SalesService, SaleRepository],
})
export class SalesModule {}
