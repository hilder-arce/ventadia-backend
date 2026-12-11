import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SaleSchema, type SaleDocument } from './sale.schema';

export interface CreateSaleData {
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
    subtotal: number;
  }>;
  total: number;
  soldBy: string;
  soldAt: Date;
}

@Injectable()
export class SaleRepository {
  constructor(@InjectModel(SaleSchema.name) private readonly model: Model<SaleDocument>) {}

  /** Expone el modelo para crear la venta dentro de la transacción. */
  getModel(): Model<SaleDocument> {
    return this.model;
  }

  async findById(id: string): Promise<SaleDocument | null> {
    return this.model.findById(id).exec();
  }

  async findBySoldAtRange(start: Date, endExclusive: Date): Promise<SaleDocument[]> {
    return this.model
      .find({ soldAt: { $gte: start, $lt: endExclusive } })
      .sort({ soldAt: -1 })
      .exec();
  }
}
