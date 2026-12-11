// Dominio puro: sin decoradores de NestJS ni de Mongoose.
export interface SaleItem {
  productId: string;
  /** Snapshot del nombre al momento de la venta. */
  name: string;
  /** Snapshot del precio al momento de la venta. */
  price: number;
  quantity: number;
  subtotal: number;
}

export class Sale {
  id!: string;
  items!: SaleItem[];
  total!: number;
  soldBy!: string;
  /** Siempre en UTC (new Date()). */
  soldAt!: Date;
  createdAt!: Date;
  updatedAt!: Date;

  static roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
  }

  static computeTotal(items: SaleItem[]): number {
    return Sale.roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));
  }
}
