import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { AuthModule } from './modules/auth/auth.module';
import { ProductsModule } from './modules/products/products.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SalesModule } from './modules/sales/sales.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('mongodbUri'),
      }),
    }),
    // Throttling (QA A2, OWASP fuerza bruta): límite global de referencia
    // 5 intentos por 60 segundos. En @nestjs/throttler v6 el TTL se
    // expresa en milisegundos (60000 ms = 60 s).
    // NO se registra ThrottlerGuard como APP_GUARD global: el guard solo
    // se aplica al método login de AuthController, para no limitar el
    // resto de la API (/auth/me, /auth/register, productos, ventas, reportes).
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 5 }],
      errorMessage:
        'Demasiados intentos de inicio de sesión. Espera 60 segundos e inténtalo de nuevo.',
    }),
    AuthModule,
    UsersModule,
    ProductsModule,
    SalesModule,
    ReportsModule,
  ],
})
export class AppModule {}
