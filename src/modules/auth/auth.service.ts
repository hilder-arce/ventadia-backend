import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload } from '../../common/types/jwt-payload.interface';
import { UsersService, type PublicUser } from '../users/users.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<PublicUser> {
    // Bootstrap: si no existe ningún usuario, el primero es OWNER
    // aunque el cliente pida otro rol o no pida ninguno.
    const count = await this.usersService.countUsers();
    const role = count === 0 ? 'OWNER' : (dto.role ?? 'SELLER');
    return this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: dto.password,
      role,
    });
  }

  async login(dto: LoginDto): Promise<{ accessToken: string; user: PublicUser }> {
    const user = await this.usersService.validateCredentials(dto.email, dto.password);
    if (!user) throw new UnauthorizedException('Credenciales inválidas');
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    return { accessToken: this.jwtService.sign(payload), user };
  }

  async me(userId: string): Promise<PublicUser> {
    return this.usersService.findById(userId);
  }

  /** Cambia la contraseña del propio usuario. La sesión (JWT actual)
   *  se mantiene: no se invalida el token. */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    await this.usersService.changePassword(userId, currentPassword, newPassword);
    return { message: 'Contraseña actualizada' };
  }
}
