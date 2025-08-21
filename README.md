<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="90" alt="Nest Logo" />
</p>

# NestAuth API

API NestJS para autenticación con Firebase y gestión de usuarios/roles, con base para módulos de chatbots, canales, conocimiento, LLM y analítica.

## Índice

- Qué incluye
- Requisitos
- Configuración (Firebase y entorno)
- Ejecución
- Documentación API (Swagger)
- Autenticación y roles
- Endpoints principales
- Validación y errores
- Notas de desarrollo

## Qué incluye

- NestJS v11 (TypeScript) con CORS y ValidationPipe global.
- Firebase Admin SDK (Auth + Firestore).
- Guards y decorador `@Auth` con roles/ownership.
- Prefijo global de rutas: `/api/v1`.
- Swagger UI en `/api/v1/docs`.
- Filtro global de excepciones y logging básico de requests.

## Requisitos

- Node.js 18+ recomendado.
- Credenciales de Firebase Admin (service account) o ADC configurado.

## Configuración

Variables típicas en `.env`:

```bash
PORT=3000
# Opción 1: ruta a Service Account JSON (local)
GOOGLE_APPLICATION_CREDENTIALS=/ruta/absoluta/al/service-account.json
```

Notas:
- No subas tus credenciales al repositorio.
- También puedes usar Application Default Credentials (ADC) si corres en GCP o tienes `gcloud auth application-default login` local.

## Ejecución

```bash
# Instalar dependencias
npm install

# Desarrollo
npm run start:dev

# Producción (build + run)
npm run build && npm run start:prod
```

Base URL: `http://localhost:3000/api/v1`

## Documentación API (Swagger)

- UI: `http://localhost:3000/api/v1/docs`
- Usa el botón “Authorize” con `Bearer <idToken>` para probar rutas protegidas.

## Autenticación y roles

- Flujo típico: el frontend obtiene un `idToken` de Firebase y lo envía en `Authorization: Bearer <idToken>`.
- Decorador `@Auth({ roles?: Role[], ownership?: string })` en controladores para proteger rutas:
  - `roles`: lista de roles permitidos.
  - `ownership`: nombre del parámetro de ruta que debe coincidir con `user.uid` (p. ej., `'id'`).

Roles definidos (`src/common/constants.ts`):

- `user_rol`
- `edit_rol`
- `admin_rol`

## Endpoints principales (resumen)

- Auth
  - `POST /api/v1/auth/register` → Requiere Bearer token; sincroniza usuario en Firestore.
  - `POST /api/v1/auth/verify` → Body `{ token, displayName? }`; verifica y sincroniza.
- Users (Firestore `users`)
  - `POST /api/v1/users` → `@Auth({ roles: ['admin_rol'] })`
  - `GET /api/v1/users/:id` → `@Auth({ roles: ['admin_rol','edit_rol'] })`
  - `PATCH /api/v1/users/:id` → `@Auth({ roles: ['admin_rol'], ownership: 'id' })`
  - `DELETE /api/v1/users/:id` → `@Auth({ roles: ['admin_rol'] })`
- Analytics
  - `GET /api/v1/analytics/metrics` → `@Auth({ roles: ['admin_rol'] })`

## Validación y errores

- ValidationPipe global: `{ whitelist: true, forbidNonWhitelisted: true, transform: true }`.
  - Se eliminan propiedades no declaradas y se rechazan (400) si llegan campos no permitidos.
- Filtro global de excepciones devuelve JSON estándar, por ejemplo:

```json
{
  "statusCode": 400,
  "path": "/api/v1/users",
  "timestamp": "2025-08-20T12:00:00.000Z",
  "message": "...detalle del error..."
}
```

## Notas de desarrollo

- CORS está habilitado; por defecto permite `http://localhost:4200`.
- Swagger y prefijo global están configurados en `src/main.ts`.
- Para extender seguridad, usa `@Auth` en nuevos endpoints y los roles de `src/common/constants.ts`.
