import { Injectable, NotFoundException } from '@nestjs/common';
import { FilterQuery } from 'mongoose';
import { Product } from './domain/product.entity';
import type { CreateProductDto } from './dto/create-product.dto';
import type { ListProductsDto } from './dto/list-products.dto';
import type { UpdateProductDto } from './dto/update-product.dto';
import { ProductRepository } from './infrastructure/product.repository';
import type { ProductDocument } from './infrastructure/product.schema';

export interface PublicProduct {
  id: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

function toPublic(doc: ProductDocument): PublicProduct {
  return {
    id: String(doc._id),
    name: doc.name,
    description: doc.description,
    price: doc.price,
    stock: doc.stock,
    isActive: doc.isActive,
    createdBy: String(doc.createdBy),
    createdAt: doc.createdAt as Date,
    updatedAt: doc.updatedAt as Date,
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly products: ProductRepository) {}

  async list(query: ListProductsDto) {
    const filter: FilterQuery<ProductDocument> = { isActive: true };
    if (query.search?.trim()) {
      // Escapa caracteres de regex para no inyectar patrones.
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: escaped, $options: 'i' };
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const { items, total } = await this.products.findMany(filter, (page - 1) * limit, limit);
    return {
      items: items.map(toPublic),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findById(id: string): Promise<PublicProduct> {
    const doc = await this.products.findById(id);
    if (!doc) throw new NotFoundException('Producto no encontrado');
    return toPublic(doc);
  }

  async create(dto: CreateProductDto, userId: string): Promise<PublicProduct> {
    Product.assertValid(dto.price, dto.stock);
    const doc = await this.products.create({
      name: dto.name.trim(),
      description: dto.description?.trim() || undefined,
      price: Product.roundPrice(dto.price),
      stock: dto.stock,
      createdBy: userId,
    });
    return toPublic(doc);
  }

  async update(id: string, dto: UpdateProductDto): Promise<PublicProduct> {
    const existing = await this.products.findById(id);
    if (!existing) throw new NotFoundException('Producto no encontrado');
    const price = dto.price !== undefined ? Product.roundPrice(dto.price) : existing.price;
    const stock = dto.stock ?? existing.stock;
    Product.assertValid(price, stock);
    const updated = await this.products.updateById(id, {
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description.trim() || undefined } : {}),
      price,
      stock,
    });
    if (!updated) throw new NotFoundException('Producto no encontrado');
    return toPublic(updated);
  }

  async deactivate(id: string): Promise<PublicProduct> {
    const doc = await this.products.findById(id);
    if (!doc) throw new NotFoundException('Producto no encontrado');
    const updated = await this.products.updateById(id, { isActive: false } as never);
    if (!updated) throw new NotFoundException('Producto no encontrado');
    return toPublic(updated);
  }
}
