import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SaleSchema, SaleSchemaFactory } from '../sales/infrastructure/sale.schema';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: SaleSchema.name, schema: SaleSchemaFactory }])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
