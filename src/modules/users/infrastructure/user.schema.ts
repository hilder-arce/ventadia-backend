import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<UserSchema>;

@Schema({ timestamps: true, collection: 'users' })
export class UserSchema {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, maxlength: 180 })
  email!: string;

  // bcrypt, select:false: nunca sale por defecto en consultas.
  @Prop({ required: true, select: false })
  passwordHash!: string;

  @Prop({ required: true, enum: ['OWNER', 'SELLER'], default: 'SELLER' })
  role!: string;

  @Prop({ default: true })
  isActive!: boolean;

  // timestamps: true (gestionados por Mongoose)
  createdAt!: Date;
  updatedAt!: Date;
}

export const UserSchemaFactory = SchemaFactory.createForClass(UserSchema);
// El índice único de email ya lo crea @Prop({ unique: true });
// no se duplica aquí para evitar la advertencia de Mongoose.
