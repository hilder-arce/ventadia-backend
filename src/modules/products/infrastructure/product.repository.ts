import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { ProductSchema, type ProductDocument } from './product.schema';

export interface CreateProductData {
  name: string;
  description?: string;
  price: number;
  stock: number;
  createdBy: string;
}

@Injectable()
export class ProductRepository {
  constructor(@InjectModel(ProductSchema.name) private readonly model: Model<ProductDocument>) {}

  async findMany(filter: FilterQuery<ProductDocument>, skip: number, limit: number) {
    const [items, total] = await Promise.all([
      this.model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return { items, total };
  }

  async findById(id: string): Promise<ProductDocument | null> {
    return this.model.findById(id).exec();
  }

  async create(data: CreateProductData): Promise<ProductDocument> {
    const doc = new this.model(data);
    return doc.save();
  }

  async updateById(id: string, patch: Partial<CreateProductData>): Promise<ProductDocument | null> {
    return this.model.findByIdAndUpdate(id, patch, { new: true }).exec();
  }
}
