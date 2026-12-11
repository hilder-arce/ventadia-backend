// Dominio puro: sin decoradores de NestJS ni de Mongoose.
export class Product {
  id!: string;
  name!: string;
  description?: string;
  /** Precio en soles, siempre con 2 decimales, > 0. */
  price!: number;
  /** Stock entero, nunca negativo. */
  stock!: number;
  isActive!: boolean;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;

  static roundPrice(price: number): number {
    return Math.round(price * 100) / 100;
  }

  static assertValid(price: number, stock: number): void {
    if (!Number.isFinite(price) || price <= 0) {
      throw new Error('El precio debe ser mayor a 0');
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error('El stock debe ser un entero mayor o igual a 0');
    }
  }
}
