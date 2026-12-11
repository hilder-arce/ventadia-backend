import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../../common/types/jwt-payload.interface';
import { AuthService } from './auth.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RegisterGuard } from './register.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Registro.
   * - Si aún no existe ningún usuario: bootstrap público, crea el primer OWNER.
   * - Si ya existen usuarios: solo un OWNER autenticado puede registrar.
   * Ver RegisterGuard.
   */
  @Post('register')
  @UseGuards(RegisterGuard)
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  /**
   * Login con throttling (QA A2, OWASP fuerza bruta): máximo 5 intentos
   * por IP cada 60 segundos. Al superar el límite la API devuelve
   * 429 Too Many Requests. El guard solo se aplica aquí: /auth/me,
   * /auth/register y el resto de la API no están limitados.
   * Nota: en @nestjs/throttler v6 (compatible con NestJS 11) la sintaxis
   * es @Throttle({ default: { limit, ttl } }) con TTL en milisegundos;
   * la sintaxis @Throttle(5, 60) es de v5, que solo soporta NestJS 10.
   */
  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  /**
   * Logout stateless: con JWT no hay sesión en el servidor que
   * invalidar. El frontend elimina el token y redirige a /login.
   * Este endpoint existe para que el cliente tenga un punto único
   * de cierre de sesión y para auditarlo en el futuro.
   */
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  logout(@CurrentUser() user: AuthenticatedUser) {
    return { message: `Sesión cerrada para ${user.email}. Elimina el token en el cliente.` };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.me(user.id);
  }

  /**
   * Cambio de contraseña del propio usuario. Si la actual es
   * incorrecta responde 400. La sesión se mantiene: el JWT actual
   * sigue siendo válido.
   */
  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      user.id,
      dto.currentPassword,
      dto.newPassword,
    );
  }
}
