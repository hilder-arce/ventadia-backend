import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';

/**
 * Guardia de registro con bootstrap:
 * - 0 usuarios en BD -> permite el registro público (primer OWNER).
 * - >= 1 usuario -> exige JWT válido con rol OWNER.
 * Así se puede crear el primer usuario sin credenciales previas
 * y después nadie puede auto-registrarse.
 */
@Injectable()
export class RegisterGuard implements CanActivate {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const count = await this.usersService.countUsers();
    if (count === 0) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Se requiere autenticación');
    }
    const token = header.slice('Bearer '.length);
    try {
      const payload = await this.jwtService.verifyAsync<{ role?: string }>(token, {
        secret: this.config.get<string>('jwt.secret'),
      });
      if (payload.role !== 'OWNER') {
        throw new ForbiddenException('Solo el Dueño puede registrar usuarios');
      }
      return true;
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      throw new UnauthorizedException('Token no válido o expirado');
    }
  }
}
