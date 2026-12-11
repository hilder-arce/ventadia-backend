// Dominio puro: sin decoradores de NestJS ni de Mongoose.
// Representa las reglas del usuario, no cómo se persiste.
export type UserRole = 'OWNER' | 'SELLER';

export class User {
  id!: string;
  name!: string;
  email!: string;
  /** Hash bcrypt. Nunca se expone en respuestas. */
  passwordHash!: string;
  role!: UserRole;
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;

  /** Vista pública: sin passwordHash. */
  toPublic(): Omit<User, 'passwordHash' | 'toPublic'> {
    const { passwordHash: _passwordHash, toPublic: _toPublic, ...rest } = this;
    void _passwordHash;
    void _toPublic;
    return rest;
  }
}
