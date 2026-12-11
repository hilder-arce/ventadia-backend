import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type ProductDocument = HydratedDocument<ProductSchema>;

@Schema({ timestamps: true, collection: 'products' })
export class ProductSchema {
  @Prop({ required: true, trim: true, maxlength: 160 })
  name!: string;

  @Prop({ trim: true, maxlength: 500 })
  description?: string;

  @Prop({ required: true, min: 0.01 })
  price!: number;

  @Prop({ required: true, min: 0, default: 0 })
  stock!: number;

  @Prop({ default: true })
  isActive!: boolean;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'UserSchema', required: true })
  createdBy!: MongooseSchema.Types.ObjectId;

  // timestamps: true (gestionados por Mongoose)
  createdAt!: Date;
  updatedAt!: Date;
}

export const ProductSchemaFactory = SchemaFactory.createForClass(ProductSchema);
ProductSchemaFactory.index({ name: 1 });
ProductSchemaFactory.index({ isActive: 1, name: 1 });
