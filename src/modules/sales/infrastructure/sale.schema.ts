import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type SaleDocument = HydratedDocument<SaleSchema>;

@Schema({ _id: false })
export class SaleItemSchema {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'ProductSchema', required: true })
  productId!: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, min: 0.01 })
  price!: number;

  @Prop({ required: true, min: 1 })
  quantity!: number;

  @Prop({ required: true, min: 0.01 })
  subtotal!: number;
}

@Schema({ timestamps: true, collection: 'sales' })
export class SaleSchema {
  @Prop({ type: [SaleItemSchema], required: true, validate: [(v: unknown[]) => v.length > 0, 'La venta debe tener al menos 1 producto'] })
  items!: SaleItemSchema[];

  @Prop({ required: true, min: 0.01 })
  total!: number;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'UserSchema', required: true })
  soldBy!: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, index: true })
  soldAt!: Date;

  // timestamps: true (gestionados por Mongoose)
  createdAt!: Date;
  updatedAt!: Date;
}

export const SaleSchemaFactory = SchemaFactory.createForClass(SaleSchema);
SaleSchemaFactory.index({ soldAt: -1 });
SaleSchemaFactory.index({ soldBy: 1, soldAt: -1 });
