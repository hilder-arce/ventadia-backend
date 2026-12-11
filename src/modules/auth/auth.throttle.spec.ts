import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import * as request from 'supertest';
import { HttpExceptionFilter } from '../../common/filters/http-exception.filter';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RegisterGuard } from './register.guard';

/**
 * QA A2 (OWASP fuerza bruta): el login admite como máximo 5 intentos
 * por IP cada 60 segundos; el 6.º debe devolver 429 con mensaje claro.
 * Usa el AuthController real con AuthService simulado, para no necesitar
 * MongoDB: el throttling ocurre en el guard, antes del handler.
 */
describe('AuthController — throttling en login (QA A2)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        // Misma configuración que src/app.module.ts (TTL v6 en ms).
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: 60000, limit: 5 }],
          errorMessage:
            'Demasiados intentos de inicio de sesión. Espera 60 segundos e inténtalo de nuevo.',
        }),
      ],
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn().mockResolvedValue({
              accessToken: 'token-de-prueba',
              user: { id: '1', email: 'a@b.c', role: 'OWNER' },
            }),
          },
        },
      ],
    })
      // Los guards de /register y /me no intervienen en el login; se
      // sustituyen para no necesitar UsersService ni MongoDB. El
      // ThrottlerGuard del login NO se sustituye: es lo que se prueba.
      .overrideGuard(RegisterGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    app = module.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('permite 5 intentos y devuelve 429 con mensaje claro en el 6.º', async () => {
    const agent = request(app.getHttpServer());
    const body = { email: 'a@b.c', password: 'CambiaEstaClave123' };

    for (let i = 1; i <= 5; i++) {
      const res = await agent.post('/auth/login').send(body);
      expect(res.status).toBe(201);
    }

    const blocked = await agent.post('/auth/login').send(body);
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toMatch(/Demasiados intentos de inicio de sesión/);
    expect(blocked.body.statusCode).toBe(429);
  });
});
