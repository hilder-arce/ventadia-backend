import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { UserRepository } from './infrastructure/user.repository';

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: 'OWNER' | 'SELLER';
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'OWNER' | 'SELLER';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function toPublic(doc: {
  _id: unknown;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): PublicUser {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    role: doc.role as 'OWNER' | 'SELLER',
    isActive: doc.isActive,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

@Injectable()
export class UsersService {
  constructor(private readonly users: UserRepository) {}

  async countUsers(): Promise<number> {
    return this.users.count();
  }

  async create(input: CreateUserInput): Promise<PublicUser> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('Ya existe un usuario con ese correo');
    }
    // bcrypt, 10 salt rounds. Nunca se guarda la contraseña en texto plano.
    const passwordHash = await bcrypt.hash(input.password, 10);
    const doc = await this.users.create({
      name: input.name.trim(),
      email: input.email.toLowerCase().trim(),
      passwordHash,
      role: input.role,
    });
    return toPublic(doc);
  }

  async findById(id: string): Promise<PublicUser> {
    const doc = await this.users.findById(id);
    if (!doc || !doc.isActive) throw new NotFoundException('Usuario no encontrado');
    return toPublic(doc);
  }

  /**
   * Actualiza el nombre del PROPIO usuario. Nunca cambia email ni rol
   * por este camino: el DTO solo admite `name`.
   */
  async updateProfile(id: string, name: string): Promise<PublicUser> {
    const current = await this.users.findById(id);
    if (!current || !current.isActive) {
      throw new NotFoundException('Usuario no encontrado');
    }
    const updated = await this.users.updateName(id, name.trim());
    if (!updated) throw new NotFoundException('Usuario no encontrado');
    return toPublic(updated);
  }

  /** Cambia la contraseña del propio usuario: verifica la actual con
   *  bcrypt y hashea la nueva con 10 rounds. Nunca devuelve el hash. */
  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const doc = await this.users.findByIdWithPassword(id);
    if (!doc || !doc.isActive) {
      throw new NotFoundException('Usuario no encontrado');
    }
    const ok = await bcrypt.compare(currentPassword, doc.passwordHash);
    if (!ok) {
      throw new BadRequestException('La contraseña actual es incorrecta');
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.users.updatePasswordHash(id, passwordHash);
  }

  /** Valida credenciales. Devuelve null si no coinciden (sin revelar el motivo). */
  async validateCredentials(
    email: string,
    password: string,
  ): Promise<PublicUser | null> {
    const doc = await this.users.findByEmailWithPassword(email);
    if (!doc || !doc.isActive) return null;
    const ok = await bcrypt.compare(password, doc.passwordHash);
    if (!ok) return null;
    return toPublic(doc);
  }
}
