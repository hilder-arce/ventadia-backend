import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { assertValidDateString, getLimaDayRangeUtc, getTodayInLima } from './timezone.helper';
import { SaleSchema, type SaleDocument } from '../sales/infrastructure/sale.schema';

export interface TopProduct {
  productId: string;
  name: string;
  quantitySold: number;
  revenue: number;
}

export interface DailyReport {
  date: string;
  totalSold: number;
  salesCount: number;
  topProducts: TopProduct[];
  sales: Array<{
    id: string;
    items: Array<{ productId: string; name: string; price: number; quantity: number; subtotal: number }>;
    total: number;
    soldBy: string;
    soldAt: Date;
  }>;
}

@Injectable()
export class ReportsService {
  constructor(@InjectModel(SaleSchema.name) private readonly saleModel: Model<SaleDocument>) {}

  /**
   * ZONA HORARIA — corrección obligatoria 2.
   * date es YYYY-MM-DD en America/Lima. Se convierte a un rango
   * UTC con getLimaDayRangeUtc() y se filtra soldAt en ese rango.
   * Nunca se usa la zona horaria local del servidor.
   */
  async getDaily(date?: string): Promise<DailyReport> {
    const day = date ?? getTodayInLima();
    try {
      assertValidDateString(day);
    } catch {
      throw new BadRequestException('date debe tener el formato YYYY-MM-DD y ser una fecha válida');
    }
    const { start, endExclusive } = getLimaDayRangeUtc(day);

    const sales = await this.saleModel
      .find({ soldAt: { $gte: start, $lt: endExclusive } })
      .sort({ soldAt: -1 })
      .exec();

    const totalSold = Math.round(sales.reduce((sum, s) => sum + s.total, 0) * 100) / 100;

    const topAgg = await this.saleModel
      .aggregate([
        { $match: { soldAt: { $gte: start, $lt: endExclusive } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.productId',
            name: { $first: '$items.name' },
            quantitySold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { quantitySold: -1, revenue: -1 } },
        { $limit: 5 },
      ])
      .exec();

    const topProducts: TopProduct[] = topAgg.map((row: { _id: unknown; name: string; quantitySold: number; revenue: number }) => ({
      productId: String(row._id),
      name: row.name,
      quantitySold: row.quantitySold,
      revenue: Math.round(row.revenue * 100) / 100,
    }));

    return {
      date: day,
      totalSold,
      salesCount: sales.length,
      topProducts,
      sales: sales.map((s) => ({
        id: String(s._id),
        items: s.items.map((item) => ({
          productId: String(item.productId),
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.subtotal,
        })),
        total: s.total,
        soldBy: String(s.soldBy),
        soldAt: s.soldAt,
      })),
    };
  }
}
