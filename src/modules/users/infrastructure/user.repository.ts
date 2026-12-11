import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserSchema, type UserDocument } from './user.schema';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: 'OWNER' | 'SELLER';
}

@Injectable()
export class UserRepository {
  constructor(@InjectModel(UserSchema.name) private readonly model: Model<UserDocument>) {}

  async count(): Promise<number> {
    return this.model.estimatedDocumentCount().exec();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.model.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  /** Solo para login: incluye passwordHash explícitamente. */
  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.model.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash').exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.model.findById(id).exec();
  }

  /** Solo para cambio de contraseña: incluye passwordHash explícitamente. */
  async findByIdWithPassword(id: string): Promise<UserDocument | null> {
    return this.model.findById(id).select('+passwordHash').exec();
  }

  async updateName(id: string, name: string): Promise<UserDocument | null> {
    return this.model.findByIdAndUpdate(id, { name }, { new: true }).exec();
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<UserDocument | null> {
    return this.model
      .findByIdAndUpdate(id, { passwordHash }, { new: true })
      .exec();
  }

  async create(data: CreateUserData): Promise<UserDocument> {
    const doc = new this.model(data);
    return doc.save();
  }
}
