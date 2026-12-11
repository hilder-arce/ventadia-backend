# VentaDía — Backend

API NestJS + TypeScript + MongoDB Atlas + Mongoose + JWT.
Productos, ventas y reporte diario. Clean Architecture + SOLID.

## Requisitos

- Node.js 24.x y npm 10.x
- Una base de datos MongoDB Atlas (replica set, necesario para las
  transacciones de ventas) o un MongoDB local en replica set.
- El frontend corre en `http://localhost:4200` por defecto.

## Instalación

```bash
cd ventadia-backend
npm install
cp .env.example .env
# Edita .env con tus valores reales (nunca subas el .env)
```

Variables en `.env` (ver `.env.example`, solo placeholders):

| Variable | Descripción |
| --- | --- |
| `MONGODB_URI` | URI de MongoDB Atlas, con usuario, contraseña y base de datos |
| `JWT_SECRET` | Secreto para firmar JWT, mínimo 32 caracteres, generado por ti |
| `JWT_EXPIRES_IN` | Expiración del token, por defecto `8h` |
| `PORT` | Puerto de la API, por defecto `3000` |
| `CORS_ORIGIN` | Origen permitido del frontend, por defecto `http://localhost:4200` |

## Correr

```bash
npm run start:dev   # desarrollo, con watch
npm run build       # compila a dist/
npm start           # producción (tras build)
npm test            # pruebas unitarias (zona horaria, etc.)
```

La API queda en `http://localhost:3000/api/v1`.

## Primer usuario OWNER (bootstrap)

1. Con la base de datos vacía (sin usuarios), registra el primer usuario:

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Hilder","email":"dueno@ventadia.local","password":"CambiaEstaClave123"}'
```

El primer usuario creado es siempre `OWNER`, aunque se pida otro rol.
Después de eso, `POST /auth/register` exige JWT de un `OWNER`.

2. Inicia sesión:

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"dueno@ventadia.local","password":"CambiaEstaClave123"}'
```

Respuesta: `{ "accessToken": "...", "user": { ... } }` (sin `passwordHash`).

3. Usa el token en el resto de llamadas:

```bash
curl http://localhost:3000/api/v1/products \
  -H 'Authorization: Bearer <accessToken>'
```

4. Cerrar sesión: `POST /api/v1/auth/logout` con el token. Es stateless:
el servidor no guarda sesión; el frontend debe eliminar el token.

## Endpoints — `/api/v1`

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/auth/register` | Bootstrap si no hay usuarios; si no, solo OWNER |
| POST | `/auth/login` | Público |
| POST | `/auth/logout` | JWT |
| GET | `/auth/me` | JWT |
| GET | `/products?search=&page=&limit=` | JWT (solo activos) |
| GET | `/products/:id` | JWT |
| POST | `/products` | Solo OWNER |
| PATCH | `/products/:id` | Solo OWNER |
| PATCH | `/products/:id/deactivate` | Solo OWNER |
| POST | `/sales` | JWT (OWNER o SELLER) |
| GET | `/sales?date=YYYY-MM-DD` | JWT |
| GET | `/sales/:id` | JWT |
| GET | `/reports/daily?date=YYYY-MM-DD` | JWT |

### Crear una venta

El cliente solo envía `productId` + `quantity`. El precio y el nombre
se toman de la base de datos, nunca del cliente.

```bash
curl -X POST http://localhost:3000/api/v1/sales \
  -H 'Authorization: Bearer <accessToken>' \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"productId":"<id>","quantity":2}]}'
```

## Garantías implementadas

- **Stock atómico:** `CreateSale` usa una transacción de MongoDB y
  `findOneAndUpdate` con `{ _id, isActive: true, stock: { $gte: quantity } }`
  y `$inc: { stock: -quantity }`. Si algún producto no tiene stock, se
  aborta la transacción: no se crea la venta ni se descuenta nada.
  Respuesta `409 Conflict` con mensaje claro. Prohibido leer stock,
  restar en memoria y guardar.
- **Zona horaria:** `soldAt` se guarda en UTC. El reporte diario recibe
  `date=YYYY-MM-DD` en America/Lima y filtra de 00:00 a 23:59:59 de Lima
  convertido a UTC (Lima es UTC-5 fijo, sin DST). Ver
  `src/modules/reports/timezone.helper.ts` y su test.
- **Seguridad:** contraseñas con bcrypt (10 salt rounds), nunca en texto
  plano; `passwordHash` con `select: false` y nunca devuelto en respuestas;
  JWT con expiración de 8h; `ValidationPipe` global con `whitelist` y
  `forbidNonWhitelisted`; CORS restringido; Helmet.
- **Throttling en login (QA A2, OWASP fuerza bruta):** `POST /auth/login`
  admite como máximo **5 intentos por IP cada 60 segundos**. Al superar
  el límite la API devuelve `429 Too Many Requests` con el mensaje
  "Demasiados intentos de inicio de sesión. Espera 60 segundos e
  inténtalo de nuevo." y la cabecera `Retry-After`. El límite se aplica
  **solo al login** (`@UseGuards(ThrottlerGuard)` + `@Throttle` en el
  método `login` de `AuthController`); `/auth/me`, `/auth/register`,
  productos, ventas y reportes no están limitados. Implementado con
  `@nestjs/throttler` v6 (compatible con NestJS 11; en v6 el TTL se
  expresa en milisegundos: `60000 ms = 60 s`), configurado en
  `src/app.module.ts` con `ThrottlerModule.forRoot({ throttlers: [{ ttl: 60000, limit: 5 }] })`.
  No hay `APP_GUARD` global, para no bloquear el resto de la API.

## Estructura

```
src/
  main.ts / app.module.ts
  config/            # configuration + validación de env
  common/            # guards, decoradores, filtro de excepciones
  modules/
    auth/            # login, registro, logout, JWT strategy
    users/           # dominio / infraestructura (Mongoose) / servicio
    products/        # dominio / infraestructura / DTOs / servicio
    sales/           # dominio / infraestructura / DTOs / servicio
    reports/         # reporte diario + timezone.helper.ts
```
