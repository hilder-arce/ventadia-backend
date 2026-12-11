import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import { getLimaDayRangeUtc, getTodayInLima } from '../reports/timezone.helper';
import { Sale } from './domain/sale.entity';
import type { CreateSaleDto } from './dto/create-sale.dto';
import { ProductSchema, type ProductDocument } from '../products/infrastructure/product.schema';
import { SaleSchema, type SaleDocument } from './infrastructure/sale.schema';
import { SaleRepository } from './infrastructure/sale.repository';

export interface PublicSaleItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface PublicSale {
  id: string;
  items: PublicSaleItem[];
  total: number;
  soldBy: string;
  soldAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

function toPublic(doc: SaleDocument): PublicSale {
  return {
    id: String(doc._id),
    items: doc.items.map((item) => ({
      productId: String(item.productId),
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.subtotal,
    })),
    total: doc.total,
    soldBy: String(doc.soldBy),
    soldAt: doc.soldAt,
    createdAt: doc.createdAt as Date,
    updatedAt: doc.updatedAt as Date,
  };
}

@Injectable()
export class SalesService {
  constructor(
    private readonly sales: SaleRepository,
    @InjectModel(ProductSchema.name) private readonly productModel: Model<ProductDocument>,
    @InjectModel(SaleSchema.name) private readonly saleModel: Model<SaleDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  /**
   * STOCK ATÓMICO — corrección obligatoria 1.
   *
   * PROHIBIDO: leer stock, restar en memoria y guardar.
   * OBLIGATORIO: transacción de MongoDB + findOneAndUpdate con
   * condición { _id, isActive: true, stock: { $gte: quantity } }
   * y $inc: { stock: -quantity }, todo dentro de la transacción.
   *
   * Si 2 ventas llegan al mismo tiempo por el mismo producto, solo
   * una puede ganar el stock: la segunda ve stock insuficiente y
   * la transacción se aborta completa. Nunca queda stock negativo,
   * nunca se crea una venta parcial.
   *
   * Requiere MongoDB en replica set (MongoDB Atlas lo es).
   */
  async createSale(dto: CreateSaleDto, userId: string): Promise<PublicSale> {
    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      const items: PublicSaleItem[] = [];

      for (const requested of dto.items) {
        // Descuento atómico y condicional, dentro de la transacción.
        // Si stock < quantity o el producto no está activo, devuelve null.
        const product = await this.productModel
          .findOneAndUpdate(
            { _id: requested.productId, isActive: true, stock: { $gte: requested.quantity } },
            { $inc: { stock: -requested.quantity } },
            { new: true, session },
          )
          .exec();

        if (!product) {
          // ¿No existe o no hay stock? Distinguir para un mensaje claro.
          const exists = await this.productModel.findById(requested.productId).session(session).exec();
          if (!exists) {
            throw new NotFoundException(`Producto no encontrado: ${requested.productId}`);
          }
          throw new ConflictException(
            `Stock insuficiente para el producto "${exists.name}": ` +
              `solicitado ${requested.quantity}, disponible ${exists.stock}`,
          );
        }

        // Precio y nombre se toman de la BD, NUNCA del cliente.
        const price = Math.round(product.price * 100) / 100;
        const subtotal = Math.round(price * requested.quantity * 100) / 100;
        items.push({
          productId: String(product._id),
          name: product.name,
          price,
          quantity: requested.quantity,
          subtotal,
        });
      }

      const total = Sale.computeTotal(items);
      const soldAt = new Date(); // UTC

      // Crear la venta dentro de la misma transacción.
      const created = await this.saleModel.create(
        [{ items, total, soldBy: userId, soldAt }],
        { session },
      );
      const saleDoc = created[0];

      await session.commitTransaction();
      return toPublic(saleDoc);
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async findById(id: string): Promise<PublicSale> {
    const doc = await this.sales.findById(id);
    if (!doc) throw new NotFoundException('Venta no encontrada');
    return toPublic(doc);
  }

  async listByDate(date?: string): Promise<PublicSale[]> {
    const day = date ?? getTodayInLima();
    const { start, endExclusive } = getLimaDayRangeUtc(day);
    const docs = await this.sales.findBySoldAtRange(start, endExclusive);
    return docs.map(toPublic);
  }
}
