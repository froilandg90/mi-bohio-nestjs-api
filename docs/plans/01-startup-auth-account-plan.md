# Plan de Implementación — Fase 1: Arranque Móvil, Anuncios Públicos, Autenticación y Cuenta

> **Propósito de este documento:** Especificación técnica completa y autocontenida para que un agente implementador construya en `mi_bohio_nestjs_api` los servicios requeridos cuando un usuario abre la aplicación móvil (`mi_bohio_mobile`), consulta el feed inicial de anuncios, restaura o inicia sesión, crea y verifica su cuenta, recupera/cambia su contraseña y gestiona los datos de su cuenta ("Mi Cuenta" y "Datos Personales"), garantizando **100 % de compatibilidad de contratos HTTP, JWT y MongoDB** con la plataforma actualmente en producción (`mi_bohio_deno_api`).

---

## Estado de implementación

> Actualizado el **2026-12-25**. Hay **25 de los 27 endpoints implementados** y **2 pendientes**: esta iteración incorpora la eliminación de cuenta con verificación de créditos y limpieza en cascada.

| Endpoint / capacidad | Estado | Implementación / observación |
| --- | --- | --- |
| `GET /mobile/app-version?platform=android\|ios` | ✅ Implementado | `MobileAppVersionModule`, colección `mobile_app_version_policies`, validación de plataforma, `Cache-Control: no-store`; omite datos administrativos. |
| `GET /catalog/currencies` | ✅ Implementado | Público; ordena por `{ order: 1, code: 1 }`, devuelve `code`, `name`, `enabled` e incluye las monedas deshabilitadas para que Flutter las filtre. |
| `GET /catalog/locations` | ✅ Implementado | Público; filtros opcionales por provincia exacta case-insensitive y municipio case-insensitive, orden `{ order: 1, province: 1 }`; normaliza `divisions: []`. |
| `GET /catalog/plans` | ✅ Implementado | Público; solo planes visibles, ordenados por `{ order: 1, plan: 1 }`; omite `price`/`currency` y calcula las capacidades de publicaciones. |
| `GET /catalog/roof-options` | ✅ Implementado | Público; filtra `enabled: true`, ordena por `{ category: 1, order: 1, code: 1 }` y agrupa `MATERIAL`/`CONDITION`. |
| `POST /auth/register` | ✅ Implementado | Normaliza email, conserva espacios de contraseña, crea usuario FREE no verificado, OTP de 15 minutos, correo Resend, bcrypt y JWT. |
| `POST /auth/login` | ✅ Implementado | Búsqueda case-insensitive, comparación bcrypt dummy al no encontrar usuario, respuestas `404`/`401` y JWT HS256 de 1 día. |
| `GET /auth/verification` | ✅ Implementado | Acepta sesiones no verificadas; devuelve el estado actual de `users.isActive` y vencimiento de OTP vigente. |
| `POST /auth/verification-otp` | ✅ Implementado | Requiere JWT (también permite sesiones no verificadas); reemplaza el OTP por uno nuevo de 6 dígitos, válido 15 minutos, y lo reenvía por Resend. |
| `POST /users/validate-otp` | ✅ Implementado | Público; compara el código de forma timing-safe, consume el OTP, activa la cuenta y devuelve un JWT verificado. |
| `POST /users/reset-password` | ✅ Implementado | Reemplaza tokens previos por un token CSPRNG de 32 bytes válido 60 minutos, envía el enlace de recuperación por Resend y responde `200`. |
| `POST /users/change-password` | ✅ Implementado | Acepta recuperación pública de un solo uso o cambio autenticado con contraseña actual; hashea y persiste el nuevo password e invalida tokens restantes. |
| `GET /users/profile` | ✅ Implementado | JWT verificado requerido, respuesta compatible, actualización de estado de suscripción y capacidades de publicación desde `catalog_plans`. |
| `PATCH /users/profile` | ✅ Implementado | JWT verificado requerido; solo actualiza `name`, `surname`, `phone` y `address`; ignora valores `""` y devuelve el perfil completo. |
| `GET /users/subscription` | ✅ Implementado | JWT verificado requerido; comparte la proyección del perfil, refresca y persiste cambios de estado de suscripción. |
| `GET /users/verify-redirect` | ✅ Implementado | Público; HTML `text/html` abre `org.mibohio.app://verify/.../code/...` con valores codificados y fallback a los 1.5 s. |
| `GET /users/change-password-redirect` | ✅ Implementado | Público; HTML `text/html` abre `org.mibohio.app://change_password?...` con valores codificados y fallback a los 1.5 s. |
| `POST /users/fcm-token` | ✅ Implementado | JWT verificado requerido; rechaza token vacío, registra mediante `$addToSet` idempotente y devuelve el mensaje heredado. |
| `DELETE /users/fcm-token` | ✅ Implementado | JWT verificado requerido; rechaza token vacío, elimina mediante `$pull` idempotente y devuelve el mensaje heredado. |
| `DELETE /users/account` | ✅ Implementado | JWT verificado requerido; bloquea saldo de créditos positivo y limpia imágenes, anuncios, interacciones, notificaciones, tokens y datos asociados antes de eliminar usuario y cuenta de créditos. |
| `GET /dwellings/list` | ✅ Implementado | Feed público paginado; soporta filtros de anuncios, incluidos `popular=true` y `recent=true` usados por la app, y conserva la forma de respuesta y presentación de imágenes del contrato Deno. |
| `GET /dwellings/my-dwellings` | ✅ Implementado | JWT verificado requerido; limita por `user.email` del token, pagina con la respuesta estándar y conserva anuncios propios inactivos, vencidos e importados. |
| `GET /dwellings/publication-eligibility` | ✅ Implementado | JWT verificado requerido; aplica capacidades del plan, ventana gratuita y anuncios contabilizables; conserva reasons y precio/moneda del add-on del contrato Deno. |
| `GET /notifications/deliveries` | ✅ Implementado | JWT verificado requerido; filtra por `userId`, ordena `createdAt: -1`, mapea `_id -> id` y omite valores `null`. |
| `GET /notifications/search-preferences` | ✅ Implementado | JWT verificado requerido; filtra por `userId`, ordena `createdAt: 1`, deriva `EXPIRED` sin escribir y aplica defaults/`withoutNulls`. |
| `CatalogModule` — lectura interna de capacidades | ✅ Slice interno | Provee el lookup usado por perfil y elegibilidad; sus cuatro endpoints HTTP de lectura (`currencies`, `locations`, `plans`, `roof-options`) están implementados. |
| Resto de Auth, Users, catálogos, créditos, notificaciones e Inmuebles | ⏳ Pendiente | Ver el inventario de etapas al final de este plan. Los slices indicados arriba no completan las demás operaciones de esos módulos; las demás rutas de Inmuebles siguen fuera de esta fase. |

**Base compartida lista parcialmente:** Configuración Zod y Mongo, conexión Mongoose con `autoIndex: false`, `DomainError`/filtro HTTP, `MongoId`, validación Zod, decoradores `@Public`/`@AllowUnverified`/`@OptionalAuth`/`@CurrentUser`, guard JWT compatible con tokens legacy y autenticación opcional, y CORS/OpenAPI. No se implementó aún `HealthModule`.

**Verificación de esta iteración:** `npm run lint`, `npm test` (**48 archivos, 127 tests**), `npm run test:e2e` (**24 tests**) y `npm run build`. El e2e usa MongoDB aislado y reemplaza los puertos de correo y Cloudinary por mocks; no realiza envíos externos.

### Pendiente inmediato

- Auth: `GET /auth/me`.
- Credits: `GET /me/credit-account`.
- Completar `credits` y las operaciones pendientes de `notifications` (solo los dos GET de lectura están implementados).
- `GET /dwellings/list`, `GET /dwellings/my-dwellings` y `GET /dwellings/publication-eligibility` ya están implementados; detalle, creación/edición y demás operaciones de Inmuebles se mantienen en la fase posterior correspondiente.
- Completar health/readiness y la suite de paridad integral descrita en las etapas 1, 4, 5 y 8.

---

## 1. Instrucciones Obligatorias para el Agente Implementador

Antes de escribir cualquier línea de código:

1. **Carga las skills obligatorias del repositorio**:
   - `hexagonal-architecture` (y sus referencias `references/module-blueprint.md` y `references/shared-and-cross-module.md`).
   - `hexagonal-testing`.
   - `nestjs` y `nestjs-production` (para configuración con `@nestjs/config`, observabilidad con `@nestjs/observe` ya presente en `src/app.module.ts`, `@nestjs/throttler` y `@nestjs/terminus`).
2. **Respeta estrictamente las reglas de `AGENTS.md`**:
   - **Arquitectura Hexagonal Modular**: cada capacidad de negocio vive en `src/modules/<feature>/{domain,application,infrastructure}` + `<feature>.module.ts`, y las primitivas transversales mínimas en `src/shared/{domain,application,infrastructure}`.
   - **`domain/` 100 % TypeScript puro**: cero imports de `@nestjs/*`, Mongoose, Zod o HTTP.
   - **`application/` con DI pragmática**: únicamente `Injectable` e `Inject` de `@nestjs/common`. Cero `HttpException`, cero modelos de Mongoose, cero DTOs HTTP.
   - **ESM + `isolatedModules`**: todos los imports relativos terminan en `.js`; usa `import type` para interfaces de puertos inyectadas con `@Inject(PORT_SYMBOL)` y *value imports* para clases concretas inyectadas por constructor; prohibidos los ficheros barril (`index.ts`).
   - **Tests en Vitest (`vi.fn()`)**: tests unitarios puros para `domain/` y `application/use-cases/`, tests de integración para adaptadores/mappers Mongoose y tests e2e con Supertest para los contratos HTTP.

---

## 2. Mapa Real de Llamadas de la App Móvil (`mi_bohio_mobile`)

El análisis del código fuente Flutter (`lib/main.dart`, `lib/widgets/blocs/multi_bloc_provider.dart`, `lib/widgets/app_update_gate.dart`, `lib/repository/api_provider.dart`, `lib/config/router/app_router.dart` y pantallas de cuenta/autenticación) revela exactamente qué ocurre al abrir y usar la app:

### 2.1 Secuencia exacta al abrir la app (Cold Start / Resume)

Al instanciar `MultiProviderBloc` y montar `MyApp`, la app dispara automáticamente en paralelo:

1. **Gate de versión móvil (`AppUpdateBloc` + `AppUpdateGate`)**:
   - Llama a `GET /mobile/app-version?platform=android|ios` con **timeout de 5 segundos** (y vuelve a verificar al resumir la app cada ≥ 15 min).
   - Mientras no hay caché local previa, `AppUpdateGate` bloquea la UI mostrando una pantalla de carga con spinner (`_UpdateCheckingScreen`). Debe responder rápido (< 100 ms) y con cabecera `Cache-Control: no-store`.
2. **Restauración de sesión (`AuthBloc` -> `RestoreAuthSession`)**:
   - Lee `userData` de `SharedPreferences` (`TokenModel`: `access_token`, `id`, `user_name`, `verified`) con vigencia local de 24 h o `exp` del JWT.
   - **Sesiones heredadas**: si `tokenModel.verified == null`, dispara inmediatamente `GET /auth/verification` con `Authorization: Bearer <token>` para sincronizar si el correo está verificado.
3. **Interceptor global de verificación (`_EmailVerificationAwareClient` en `ApiProvider`)**:
   - Envuelve **todas** las peticiones HTTP de la app.
   - Si **cualquier** endpoint responde HTTP `403` con cuerpo JSON `{"error": "EmailNotVerified", ...}`, llama a `AuthSessionService.instance.markUnverified()` y `GoRouter` redirige automáticamente al usuario a `/verify/:userId` (`OtpVerificationPage`).
4. **Precarga de catálogos (`CatalogBloc` -> `LoadCatalogs`)**:
   - Dispara secuencialmente sin `Authorization`:
     - `GET /catalog/currencies`
     - `GET /catalog/locations`
     - `GET /catalog/plans`
     - `GET /catalog/roof-options`
5. **Bootstrap de suscripción, push y alertas (`NotificationBloc._bootstrap()`)**:
   - Se ejecuta siempre al iniciar la app (incluso sin sesión iniciada; sin token recibe `401` y con token sin verificar recibe `403 EmailNotVerified`):
     - `GET /notifications/deliveries`
     - `GET /users/subscription` -> al terminar sincroniza el token FCM del dispositivo llamando a `POST /users/fcm-token` (si permisos push autorizados) o `DELETE /users/fcm-token` (si no autorizados y había token previo).
     - `GET /notifications/search-preferences`
6. **Feed inicial de anuncios (slice de lectura incluido en esta Fase 1)**:
   - Al entrar al flujo principal, `PopularBloc` llama a `GET /dwellings/list?page=1&limit=3&popular=true` y `RecientsBloc` a `GET /dwellings/list?page=1&limit=3&recent=true`.
   - El feed público y el listado autenticado de anuncios propios devuelven paginación `{ data, total, totalPages, currentPage }`. `MyDwellingsBloc` consulta `GET /dwellings/my-dwellings`; el flujo de publicación consulta `GET /dwellings/publication-eligibility` para decidir cobertura y mostrar la opción de add-on. Detalle, escritura, likes y administración permanecen en la fase posterior de Inmuebles.

### 2.2 Flujos de Cuenta de Usuario y Autenticación

- **Pantalla "Mi Cuenta" (`ConfigurationPage`)**:
  - `GET /users/profile` (`ProfileBloc`)
  - `GET /users/subscription` (`NotificationBloc`)
  - `GET /me/credit-account` (muestra la tarjeta **"Créditos Mi Bohío"** bajo el correo del usuario)
  - `GET /notifications/deliveries` (calcula el contador de notificaciones no leídas en la campana superior)
- **Pantalla "Datos Personales" (`EditProfilePage`)**:
  - `GET /users/profile`
  - `PATCH /users/profile` (envía `name`, `surname`, `phone` con prefijo como `+53XXXXXXXX`, `address`)
  - `DELETE /users/account` (si responde `409`, muestra botón *"Ver créditos"* hacia `CreditWalletPage`)
- **Registro, Login, Verificación OTP y Contraseñas**:
  - `POST /auth/register` -> guarda sesión con `verified: false`
  - `POST /auth/login` -> guarda sesión con `verified` y precarga `GET /users/profile` (o redirige a `/verify/:userId` si `verified == false`)
  - `GET /auth/me` -> devuelve claims del usuario autenticado (`allowUnverified`)
  - `GET /auth/verification` -> consulta `{ verified, otpExpiresAt }` para el temporizador de reenvío en `OtpVerificationPage`
  - `POST /auth/verification-otp` -> reenvía correo con código OTP de 6 dígitos
  - `POST /users/validate-otp` -> valida código OTP (manual o vía deep link `/verify/:userId/code/:code`), activa al usuario y devuelve **nuevo `access_token` con `verified: true`**
  - `GET /users/verify-redirect` -> página HTML puente desde el botón del correo hacia `org.mibohio.app://verify/:userId/code/:otp`
  - `POST /users/reset-password` -> genera token de recuperación y envía correo con enlace
  - `GET /users/change-password-redirect` -> página HTML puente desde el correo hacia `org.mibohio.app://change_password?userId=...&token=...`
  - `POST /users/change-password` -> **endpoint dual**:
    1. *Sin cabecera `Authorization`* (`ChangePasswordPage` desde deep link): `{ userId, token, newPassword }`.
    2. *Con cabecera `Authorization: Bearer <jwt>`* (`UpdatePasswordPage` desde "Mi Cuenta"): `{ currentPassword, newPassword }`.

---

## 3. Persistencia MongoDB y Matriz Crítica de Tipos de ID

El nuevo API se conectará **a la misma base de datos MongoDB** (`MONGODB_URI`) usando `@nestjs/mongoose` (`mongoose`), reutilizando exactamente los nombres de colección actuales para que los usuarios, sesiones JWT activas y datos existentes funcionen sin migración destructiva.

> **TRAMPA CRÍTICA DE TIPOS EN MONGODB:** En la base de datos actual, algunas colecciones almacenan `userId` como **`ObjectId`** y otras como **`String` (24 hex)**. Equivocar el tipo en una consulta devuelve `null` / `[]` silenciosamente o deja datos huérfanos al borrar cuentas. Respeta esta tabla al pie de la letra:

| Colección MongoDB | Módulo Propietario | Clave Primaria | Campo de referencia a Usuario y **Tipo Exacto** | Índices / Notas Críticas |
| --- | --- | --- | --- | --- |
| `users` | `users` | `_id: ObjectId` | `_id: ObjectId` | `email` único; `versionKey: false`; `isActive` indica correo verificado; `subscription` embebido; `fcmTokens: string[]` |
| `verificationtokens` | `auth` | `_id: ObjectId` | **`userId: ObjectId`** | `timestamps: true`, `versionKey: false`, TTL index `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` |
| `passwordresettokens` | `auth` | `_id: ObjectId` | **`userId: ObjectId`** | `timestamps: true`, `versionKey: false`, TTL index `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` |
| `mobile_app_version_policies` | `mobile-app-version` | `_id: ObjectId` | `updatedBy.id: String` | `platform` único (`"ANDROID"` \| `"IOS"`), `timestamps: true`, `versionKey: false` |
| `catalog_currencies` | `catalog` | `_id: ObjectId` | N/A | Lectura ordenada por `{ order: 1, code: 1 }` |
| `catalog_locations` | `catalog` | `_id: ObjectId` | N/A | Lectura ordenada por `{ order: 1, province: 1 }` |
| `catalog_plans` | `catalog` | `_id: ObjectId` | N/A | `plan`: `"FREE"` \| `"PAID"` \| `"ADMIN"`; orden `{ order: 1, plan: 1 }` |
| `catalogroofoptions` | `catalog` | `_id: ObjectId` | N/A | Filtrar `{ enabled: true }`; orden `{ category: 1, order: 1, code: 1 }` |
| `credit_accounts` | `credits` | `_id: ObjectId` | **`userId: String`** (`unique`) | `balanceCredits: Number` (entero ≥ 0) |
| `searchpreferences` | `notifications` | `_id: ObjectId` | **`userId: String`** | Preferencias de alertas por usuario |
| `notification_deliveries` | `notifications` | `_id: ObjectId` | **`userId: String`** | Historial de entregas; orden `{ createdAt: -1 }` |
| `dwellings` *(listados y elegibilidad en Fase 1; demás rutas en fase posterior)* | `dwellings` | `_id: ObjectId` | **`"user.id": String`** | `details[].external_id` se presenta como `public_id`; conservar campos heredados y filtros del feed |
| `dwellinglikes` *(solo limpieza en Fase 1)* | *(futuro `dwellings`)* | `_id: ObjectId` | **`userId: ObjectId`**, `dwellingId: ObjectId` | Al borrar cuenta, decrementar `likesCount` en `dwellings` ajenos antes de borrar likes |
| `dwellingviews` *(solo limpieza en Fase 1)* | *(futuro `dwellings`)* | `_id: ObjectId` | **`userId: ObjectId`**, `dwellingId: ObjectId` | Limpiar vistas del usuario al borrar cuenta |
| `contactmessages` *(solo limpieza en Fase 1)* | *(futuro `contact`)* | `_id: ObjectId` | **`"user.id": String`** | Limpiar mensajes al borrar cuenta |

Configura Mongoose con `autoIndex: false` en la conexión global para no bloquear el arranque en producción, asegurando índices explícitamente solo donde corresponda o en scripts/migraciones controladas.

---

## 4. Diseño Modular Hexagonal en `mi_bohio_nestjs_api`

### 4.1 Árbol de Directorios Objetivo

*(Elimina o reemplaza `AppController`/`AppService` de muestra únicamente si no rompe ningún test requerido; actualiza `test/app.e2e-spec.ts` acorde a los módulos reales y `/health`.)*

```text
src/
├── main.ts
├── app.module.ts
├── shared/
│   ├── domain/
│   │   ├── errors/
│   │   │   └── domain.error.ts                      # Base DomainError (statusCode semántico + errorName + message)
│   │   └── value-objects/
│   │       └── mongo-id.vo.ts                       # Validador puro de 24 hex ("Identificador no válido")
│   ├── application/
│   │   └── ports/
│   │       └── out/
│   │           └── clock.port.ts                    # Opcional para tests deterministas de expiración
│   └── infrastructure/
│       ├── config/
│       │   ├── env.schema.ts                        # Zod schema de variables de entorno
│       │   └── app-config.module.ts                 # ConfigModule global tipado
│       ├── database/
│       │   └── database.module.ts                   # MongooseModule.forRootAsync
│       └── http/
│           ├── configure-app.ts                     # CORS, pipes, shutdown hooks compartidos con tests e2e
│           ├── decorators/
│           │   ├── public.decorator.ts              # @Public()
│           │   ├── allow-unverified.decorator.ts    # @AllowUnverified()
│           │   ├── optional-auth.decorator.ts       # @OptionalAuth()
│           │   └── current-user.decorator.ts        # @CurrentUser()
│           ├── filters/
│           │   └── domain-exception.filter.ts       # APP_FILTER -> { statusCode, message, error }
│           └── pipes/
│               └── zod-validation.pipe.ts           # Pipe global/por ruta -> 400 { statusCode, message: string[], error: "Bad Request" }
│
└── modules/
    ├── mobile-app-version/
    │   ├── domain/
    │   │   ├── entities/app-version-policy.entity.ts
    │   │   └── errors/app-version-policy.errors.ts
    │   ├── application/
    │   │   ├── ports/out/app-version-policy-repository.port.ts
    │   │   └── use-cases/get-app-version-policy.use-case.ts
    │   ├── infrastructure/
    │   │   └── adapters/
    │   │       ├── in/http/
    │   │       │   ├── mobile-app-version.controller.ts
    │   │       │   └── dto/app-version-policy.http-dto.ts
    │   │       └── out/persistence/
    │   │           ├── mongoose-app-version-policy-repository.adapter.ts
    │   │           ├── entities/app-version-policy.schema.ts
    │   │           └── mappers/app-version-policy-persistence.mapper.ts
    │   └── mobile-app-version.module.ts
    │
    ├── catalog/
    │   ├── domain/
    │   │   ├── entities/
    │   │   │   ├── currency.entity.ts
    │   │   │   ├── location.entity.ts
    │   │   │   ├── plan.entity.ts                   # PlanCode, planCodeForSubscription, publicationAllowance
    │   │   │   └── roof-option.entity.ts
    │   │   └── errors/catalog.errors.ts
    │   ├── application/
    │   │   ├── ports/out/
    │   │   │   ├── catalog-repository.port.ts
    │   │   │   └── plan-publication-config.port.ts
    │   │   └── use-cases/
    │   │       ├── list-currencies.use-case.ts
    │   │       ├── list-locations.use-case.ts
    │   │       ├── list-visible-plans.use-case.ts
    │   │       ├── list-roof-options.use-case.ts
    │   │       └── get-plan-publication-capabilities.use-case.ts  # Exportado para UsersModule
    │   ├── infrastructure/
    │   │   └── adapters/
    │   │       ├── in/http/
    │   │       │   ├── catalog.controller.ts
    │   │       │   └── dto/catalog.http-dto.ts
    │   │       └── out/
    │   │           ├── config/env-plan-publication-config.adapter.ts
    │   │           └── persistence/
    │   │               ├── mongoose-catalog-repository.adapter.ts
    │   │               └── entities/catalog.schemas.ts
    │   └── catalog.module.ts
    │
    ├── dwellings/                                   # Slices de Fase 1: listados y elegibilidad
    │   ├── domain/
    │   │   ├── entities/dwelling-listing.entity.ts
    │   │   └── services/publication-eligibility.policy.ts
    │   ├── application/
    │   │   ├── ports/out/
    │   │   │   ├── dwelling-listing-repository.port.ts
    │   │   │   └── publication-eligibility.port.ts
    │   │   └── use-cases/
    │   │       ├── list-public-dwellings.use-case.ts
    │   │       ├── list-my-dwellings.use-case.ts
    │   │       └── get-dwelling-publication-eligibility.use-case.ts
    │   ├── infrastructure/
    │   │   └── adapters/
    │   │       ├── in/http/
    │   │       │   ├── dwellings.controller.ts
    │   │       │   └── dto/
    │   │       │       ├── dwelling-list-query.schema.ts
    │   │       │       └── dwelling-publication-eligibility.http-dto.ts
    │   │       └── out/
    │   │           ├── persistence/
    │   │           │   ├── mongoose-dwelling-listing-repository.adapter.ts
    │   │           │   ├── mongoose-dwelling-publication-eligibility-repository.adapter.ts
    │   │           │   ├── entities/dwelling.schema.ts
    │   │           │   └── mappers/dwelling-listing-persistence.mapper.ts
    │   │           └── users/in-process-publication-account-lookup.adapter.ts
    │   └── dwellings.module.ts
    │
    ├── credits/                                     # Slice de Fase 1 (lectura y validación de saldo)
    │   ├── domain/
    │   │   └── entities/credit-account.entity.ts
    │   ├── application/
    │   │   ├── ports/out/credit-account-repository.port.ts
    │   │   └── use-cases/
    │   │       ├── get-my-credit-account.use-case.ts              # Exportado también para UsersModule
    │   │       └── delete-empty-credit-account.use-case.ts        # Exportado para borrado de cuenta
    │   ├── infrastructure/
    │   │   └── adapters/
    │   │       ├── in/http/me-credit.controller.ts
    │   │       └── out/persistence/
    │   │           ├── mongoose-credit-account-repository.adapter.ts
    │   │           └── entities/credit-account.schema.ts
    │   └── credits.module.ts
    │
    ├── notifications/                               # Slice de Fase 1 (lecturas de arranque y limpieza de usuario)
    │   ├── domain/
    │   │   └── entities/
    │   │       ├── search-preference.entity.ts      # Derivación de estado EXPIRED en lectura
    │   │       └── notification-delivery.entity.ts
    │   ├── application/
    │   │   ├── ports/out/
    │   │   │   ├── search-preference-repository.port.ts
    │   │   │   └── notification-delivery-repository.port.ts
    │   │   └── use-cases/
    │   │       ├── list-user-search-preferences.use-case.ts
    │   │       ├── list-user-notification-deliveries.use-case.ts
    │   │       └── delete-user-notification-data.use-case.ts      # Exportado para borrado de cuenta
    │   ├── infrastructure/
    │   │   └── adapters/
    │   │       ├── in/http/
    │   │       │   ├── notifications-read.controller.ts
    │   │       │   └── dto/notifications-read.http-dto.ts
    │   │       └── out/persistence/
    │   │           ├── mongoose-search-preference-repository.adapter.ts
    │   │           ├── mongoose-notification-delivery-repository.adapter.ts
    │   │           ├── entities/notifications.schemas.ts
    │   │           └── mappers/notifications-persistence.mapper.ts
    │   └── notifications.module.ts
    │
    ├── users/
    │   ├── domain/
    │   │   ├── entities/
    │   │   │   ├── user.entity.ts                   # Aggregate Root + refreshSubscriptionState
    │   │   │   └── user-subscription.vo.ts
    │   │   └── errors/user.errors.ts
    │   ├── application/
    │   │   ├── ports/out/
    │   │   │   ├── user-repository.port.ts
    │   │   │   ├── plan-capabilities-lookup.port.ts
    │   │   │   ├── user-credit-balance.port.ts
    │   │   │   └── user-account-cascade-cleanup.port.ts
    │   │   └── use-cases/
    │   │       ├── get-user-profile.use-case.ts
    │   │       ├── update-user-profile.use-case.ts
     │   │       ├── get-user-subscription.use-case.ts              # Exportado para DwellingsModule
    │   │       ├── register-fcm-token.use-case.ts
    │   │       ├── remove-fcm-token.use-case.ts
    │   │       ├── delete-user-account.use-case.ts
    │   │       ├── find-user-for-auth.use-case.ts                 # Exportado para AuthModule
    │   │       ├── create-unverified-user.use-case.ts             # Exportado para AuthModule
    │   │       ├── mark-user-verified.use-case.ts                 # Exportado para AuthModule
    │   │       └── update-user-password-hash.use-case.ts          # Exportado para AuthModule
    │   ├── infrastructure/
    │   │   └── adapters/
    │   │       ├── in/http/
    │   │       │   ├── users.controller.ts                        # /users/profile, subscription, fcm-token, account
    │   │       │   ├── user-redirects.controller.ts               # /users/verify-redirect, change-password-redirect
    │   │       │   └── dto/users.http-dto.ts
    │   │       └── out/
    │   │           ├── persistence/
    │   │           │   ├── mongoose-user-repository.adapter.ts
    │   │           │   ├── entities/user.schema.ts
    │   │           │   └── mappers/user-persistence.mapper.ts
    │   │           ├── catalog/in-process-plan-capabilities.adapter.ts
    │   │           ├── credits/in-process-user-credit-balance.adapter.ts
    │   │           └── cleanup/
    │   │               ├── mongoose-user-cascade-cleanup.adapter.ts
    │   │               └── cloudinary-image-destroy.helper.ts
    │   └── users.module.ts
    │
    └── auth/
        ├── domain/
        │   ├── entities/
        │   │   ├── verification-token.entity.ts
        │   │   └── password-reset-token.entity.ts
        │   ├── value-objects/authenticated-user.vo.ts
        │   └── errors/auth.errors.ts
        ├── application/
        │   ├── ports/out/
        │   │   ├── token-service.port.ts            # signUser + verifyUserToken
        │   │   ├── password-hasher.port.ts          # hash + verify + dummyVerify (timing-safe)
        │   │   ├── verification-token-repository.port.ts
        │   │   ├── password-reset-token-repository.port.ts
        │   │   ├── auth-user-identity.port.ts       # ACL hacia UsersModule
        │   │   └── auth-email-sender.port.ts
        │   └── use-cases/
        │       ├── login-user.use-case.ts
        │       ├── register-user.use-case.ts
        │       ├── get-authenticated-user.use-case.ts
        │       ├── get-verification-status.use-case.ts
        │       ├── resend-verification-otp.use-case.ts
        │       ├── validate-verification-otp.use-case.ts
        │       ├── reset-password.use-case.ts
        │       └── change-password.use-case.ts
        ├── infrastructure/
        │   └── adapters/
        │       ├── in/http/
        │       │   ├── auth.controller.ts           # /auth/login, /auth/me, /auth/verification, /auth/register, /auth/verification-otp
        │       │   ├── users-verification.controller.ts # /users/validate-otp
        │       │   ├── users-password.controller.ts # /users/reset-password, /users/change-password
        │       │   ├── guards/jwt-auth.guard.ts     # APP_GUARD global
        │       │   └── dto/auth.http-dto.ts
        │       └── out/
        │           ├── jwt/jose-token-service.adapter.ts
        │           ├── security/bcrypt-password-hasher.adapter.ts
        │           ├── users/in-process-user-identity.adapter.ts
        │           ├── mail/
        │           │   ├── resend-auth-email.adapter.ts
        │           │   └── email-template.renderer.ts
        │           └── persistence/
        │               ├── mongoose-verification-token-repository.adapter.ts
        │               ├── mongoose-password-reset-token-repository.adapter.ts
        │               └── entities/auth-tokens.schemas.ts
        └── auth.module.ts
```

### 4.2 Grafo Acíclico de Dependencias entre Módulos

```text
AuthModule ──────► UsersModule ──────► CatalogModule
                       │
                       ├─────────────► CreditsModule
                       └─────────────► NotificationsModule

MobileAppVersionModule (independiente)
DwellingsModule ──► UsersModule ──► CatalogModule
       └──────────────────────────► CatalogModule
```

- **Cero dependencias circulares (`forwardRef` prohibido)**.
- Cada comunicación entre módulos atraviesa un **Outbound Port** en `application/ports/out/` del módulo consumidor y un **Adaptador ACL (`in-process-*.adapter.ts`)** en `infrastructure/adapters/out/` que inyecta únicamente Casos de Uso exportados por el módulo proveedor.

---

## 5. Especificación Transversal: JWT, Guardas, Validación y Errores

### 5.1 Contrato JWT (`JoseTokenServiceAdapter` o `@nestjs/jwt`)

> **NO usar `TokenService` de `@nestjs/authentication` directamente para firmar/verificar `JWT_SECRET`:** `@nestjs/authentication` exige claves de ≥ 32 bytes y aborta el arranque si el `JWT_SECRET` existente en entornos heredados es más corto. Jamás rellenes ni hagas hash del secreto o invalidarás todos los JWT activos en los teléfonos de los usuarios. Usa `jose` (`SignJWT` / `jwtVerify`) o `@nestjs/jwt` con los bytes UTF-8 exactos de `JWT_SECRET`.

- **Algoritmo**: `HS256`
- **Expiración**: `1d` (24 horas)
- **Claims firmados**:
  ```json
  {
    "sub": "<24-hex user._id>",
    "username": "<user.name ?? ''>",
    "email": "<user.email>",
    "verified": true
  }
  ```
  *(En registro o login de usuario con `isActive === false`, `verified` se firma como `false`.)*
- **Lectura de tokens heredados**: Al verificar un JWT, si el claim `verified` no existe en el payload (`undefined`), **debe interpretarse como `true`** (`verified: payload.verified !== false`). Solo `payload.verified === false` se considera no verificado.

### 5.2 Orden de Ejecución y Contrato Exacto del `JwtAuthGuard` Global (`APP_GUARD`)

En NestJS los Guards se ejecutan **antes** que los Pipes de validación. Esto coincide exactamente con el comportamiento requerido: una petición sin token con body inválido debe responder `401`, no `400`.

Registra `JwtAuthGuard` como `APP_GUARD` en `AuthModule`:

1. Si la ruta o controlador tiene `@Public()`, permite el paso.
2. Si tiene `@OptionalAuth()` (usado por `POST /users/change-password`):
   - Si viene `Authorization: Bearer <token>` y el JWT es válido, adjunta `request.user` (incluso si `verified === false`).
   - Si no viene `Authorization` o el token no es válido, adjunta `request.user = undefined` y permite el paso sin lanzar error.
3. Para todas las demás rutas (protegidas por defecto):
   - Si no hay cabecera `Authorization` o no empieza por `"Bearer "` -> **`401`**:
     ```json
     { "statusCode": 401, "message": "Token inválido", "error": "Unauthorized" }
     ```
   - Si empieza por `"Bearer "` pero el token tras el espacio está vacío -> **`401`**:
     ```json
     { "statusCode": 401, "message": "No token provided", "error": "Unauthorized" }
     ```
   - Si la firma o expiración del JWT falla, o `sub`/`email` no son `string` -> **`401`**:
     ```json
     { "statusCode": 401, "message": "Unauthorized", "error": "Unauthorized" }
     ```
   - Si `user.verified === false` y la ruta **NO** tiene `@AllowUnverified()` -> **`403`** (**CRÍTICO: `_EmailVerificationAwareClient` en Flutter depende del valor exacto `"EmailNotVerified"` en `error`**):
     ```json
     {
       "statusCode": 403,
       "message": "Debes verificar tu correo electrónico para usar la aplicación",
       "error": "EmailNotVerified"
     }
     ```

### 5.3 Formato Universal de Errores (`DomainExceptionFilter` + Validación Zod)

Toda respuesta de error HTTP del API debe mantener la forma estándar que `ApiProvider` y `api_error_message_service.dart` parsean en Flutter:

```json
{
  "statusCode": 400,
  "message": "Texto en español" ,
  "error": "Bad Request"
}
```
o en errores de validación de esquema (Zod):
```json
{
  "statusCode": 400,
  "message": ["El correo electrónico no es válido", "La contraseña nueva debe tener al menos 8 caracteres"],
  "error": "Bad Request"
}
```

- Diseña `DomainError` en `src/shared/domain/errors/domain.error.ts` con `{ code: string; kind: DomainErrorKind; message: string | string[]; errorName?: string }`.
- `DomainExceptionFilter` (`@Catch(DomainError)`, registrado con `APP_FILTER`) traduce `kind` al HTTP status (`VALIDATION` -> `400`, `UNAUTHORIZED` -> `401`, `FORBIDDEN` -> `403`, `NOT_FOUND` -> `404`, `CONFLICT` -> `409`, `EXTERNAL_FAILURE` -> `500`) y devuelve `{ statusCode, message: exception.message, error: exception.errorName ?? defaultHttpErrorName(statusCode) }`.
- `ZodValidationPipe` captura `ZodError` y lanza `BadRequestException({ statusCode: 400, message: error.issues.map(i => i.message), error: 'Bad Request' })` para que Flutter una el `string[]` limpio en español.

### 5.4 Configuración CORS (`configure-app.ts`)

Habilita CORS permitiendo:
- Orígenes fijos: `https://app.mibohio.org`, `https://admin.mibohio.org`, `https://mibohio.org`, `https://www.mibohio.org` + orígenes adicionales en `CORS_ORIGINS` (separados por coma).
- Cualquier `http(s)://localhost(:port)`, `127.0.0.1(:port)`, `[::1](:port)` y `moz-extension://<uuid>`.
- Métodos: `GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS`.
- Cabeceras: `Authorization, Content-Type, Accept`. `maxAge: 86400`.

---

## 6. Contratos HTTP Exhaustivos (27 Endpoints Planificados: 25 Implementados y 2 Pendientes)

> **ATENCIÓN A `@HttpCode` EN NESTJS:** En NestJS `@Post()` devuelve `201` por defecto. Cinco endpoints `POST` heredados devuelven **`200`** y están marcados explícitamente con `@HttpCode(200)` abajo. No omitas el decorador.

### 6.1 Módulo `mobile-app-version` (1 endpoint)

#### 1. `GET /mobile/app-version`
- **Acceso**: `@Public()`
- **Cabecera de respuesta obligatoria**: `Cache-Control: no-store`
- **Query (`Zod`)**: `platform: z.enum(['android', 'ios'])` (400 si falta o no coincide). Internamente mapea a `"ANDROID"` / `"IOS"` en `mobile_app_version_policies`.
- **Respuesta `200`** (si no existe documento en BD o `enabled === false`):
  ```json
  {
    "platform": "android",
    "enabled": false
  }
  ```
- **Respuesta `200`** (si existe y `enabled === true` — **NO incluir `updatedBy` ni `createdAt`**):
  ```json
  {
    "platform": "android",
    "enabled": true,
    "latest": { "version": "1.1.0", "build": 10 },
    "minimumSupported": { "version": "1.0.0", "build": 9 },
    "updateUrl": "https://play.google.com/store/apps/details?id=org.mibohio.app",
    "optionalMessage": "Hay una actualización disponible.",
    "requiredMessage": "Actualiza para continuar.",
    "updatedAt": "2026-10-02T00:00:00.000Z"
  }
  ```
  *(Nota: `AppVersionPolicyModel.isComplete` en Flutter lanza `FormatException` si `enabled == true` y falta cualquiera de `latest`, `minimumSupported`, `updateUrl`, `optionalMessage` o `requiredMessage`.)*

---

### 6.2 Módulo `catalog` (4 endpoints)

#### 2. `GET /catalog/currencies`
- **Acceso**: `@Public()`
- **Lógica**: Lee todas las monedas de `catalog_currencies` ordenadas por `{ order: 1, code: 1 }`. **Incluye también las que tengan `enabled: false`** (la app móvil filtra `enabled == true` en cliente).
- **Respuesta `200`**:
  ```json
  {
    "data": [
      { "code": "CUP", "name": "Peso cubano", "enabled": true },
      { "code": "USD", "name": "Dólar", "enabled": true }
    ]
  }
  ```

#### 3. `GET /catalog/locations`
- **Acceso**: `@Public()`
- **Query opcional**: `province?: string`, `town?: string`.
  - Si viene `province`, recorta espacios exteriores y filtra `province` con coincidencia exacta case-insensitive (`^...$`, `i`); un valor vacío no aplica filtro.
  - Ordena por `{ order: 1, province: 1 }`.
  - Si viene `town`, filtra `towns` por `name.toLocaleLowerCase() === town.trim().toLocaleLowerCase()` y descarta provincias que queden sin `towns`.
  - Si un municipio en BD no tiene `divisions`, devuelve `"divisions": []`.
- **Respuesta `200`**:
  ```json
  {
    "data": [
      {
        "province": "La Habana",
        "towns": [
          { "name": "Playa", "divisions": ["Miramar", "Siboney"] }
        ]
      }
    ]
  }
  ```

#### 4. `GET /catalog/roof-options`
- **Acceso**: `@Public()`
- **Lógica**: Consulta `catalogroofoptions` filtrando **`{ enabled: true }`** y ordenando por `{ category: 1, order: 1, code: 1 }`. Agrupa en `materials` (`category === "MATERIAL"`) y `conditions` (`category === "CONDITION"`).
- **Respuesta `200`**:
  ```json
  {
    "data": {
      "materials": [{ "category": "MATERIAL", "code": "CONCRETO", "label": "Concreto", "enabled": true }],
      "conditions": [{ "category": "CONDITION", "code": "BUENO", "label": "Bueno", "enabled": true }]
    }
  }
  ```

#### 5. `GET /catalog/plans`
- **Acceso**: `@Public()`
- **Lógica**:
  - Consulta `catalog_plans` filtrando **`{ visible: true }`** y ordenando por `{ order: 1, plan: 1 }`.
  - **Omite `price` y `currency` deliberadamente**.
  - Calcula `included = publicationAllowance(doc.plan, doc.capabilities?.publications?.included)`:
    - Si `storedIncluded === undefined`: `ADMIN -> null`, `FREE -> 1`, `PAID -> 4`.
    - Si `storedIncluded === null`: `null` (ilimitado).
    - Si es entero `>= 1`: `storedIncluded`; en otro caso lanza error `Invalid publication allowance for plan <plan>`.
  - Solo si `doc.plan === 'FREE'`, añade `periodDays: FREE_PLAN_ACTIVE_DAYS` (default `30`) y `visibleWindowDays: FREE_PLAN_PUBLICATION_WINDOW_DAYS` (default `15`).
- **Respuesta `200`**:
  ```json
  {
    "data": [
      {
        "plan": "FREE",
        "description": "Gratis",
        "advantages": ["Publicar 1 anuncio"],
        "visible": true,
        "capabilities": {
          "publications": {
            "included": 1,
            "unlimited": false,
            "periodDays": 30,
            "visibleWindowDays": 15
          }
        }
      },
      {
        "plan": "PAID",
        "description": "De pago",
        "advantages": ["Hasta 4 anuncios"],
        "visible": true,
        "publicationAllowance": 4,
        "capabilities": {
          "publications": {
            "included": 4,
            "unlimited": false
          }
        }
      }
    ]
  }
  ```

---

### 6.3 Módulo `auth` (8 endpoints)

#### 6. `POST /auth/login` — **`@HttpCode(200)`**, `@Public()`
- **Body (`Zod`)**:
  - `email`: `z.email({ error: "El correo electrónico no es válido" })`
  - `password`: `z.string({ error: "La contraseña es obligatoria" }).min(1, "La contraseña es obligatoria")`
- **Lógica**:
  - Busca usuario en `users` por `email` trimmed **case-insensitive** (`^<escaped>$`, `i`).
  - Si no existe: ejecuta comparación bcrypt contra un hash dummy constante (mitigación de canal lateral por tiempo) y responde **`404`** `"Usuario no encontrado"`.
  - Si `bcrypt.compare(password, user.password)` es `false`: responde **`401`** `"Credenciales no válidas"`.
  - `verified = user.isActive !== false`.
  - Firma JWT (`1d`) con `{ sub: id, username: user.name ?? "", email: user.email, verified }`.
- **Respuesta `200`**:
  ```json
  {
    "access_token": "<jwt>",
    "id": "66f0...",
    "user_name": "Froilán",
    "verified": true
  }
  ```

#### 7. `POST /auth/register` — **`@HttpCode(201)`**, `@Public()`
- **Body (`Zod`)**:
  - `email`: `z.email({ error: "El correo electrónico no es válido" })`
  - `password`: `z.string({ error: "La contraseña es obligatoria" }).min(5, "La contraseña debe tener al menos 5 caracteres")` *(ver Sección 7.1 sobre no hacer `.trim()` silencioso al password y normalizar email)*.
  - `isActive`: `z.boolean().optional()` (se ignora para seguridad; todo usuario registrado nace con `isActive: false`).
- **Lógica**:
  - Normaliza `normalizedEmail = email.trim().toLowerCase()`.
  - Comprueba existencia case-insensitive en `users` (y captura error Mongo `11000` por concurrencia); si ya existe -> **`409`** `"Correo en uso"`.
  - Hashea contraseña con `bcrypt` (cost `10`), crea usuario con `isActive: false`, `fcmTokens: []` y suscripción `FREE` inicial (`plan: "FREE", status: "ACTIVE", startedAt: now, expiresAt: now + 30d, ads: []`).
  - Elimina OTPs previos del usuario en `verificationtokens`, genera OTP numérico criptográfico de 6 dígitos (`000000`–`999999`), guarda en `verificationtokens` con `expiresAt = now + 15 min`.
  - Envía correo por Resend (`subject: "MiBohío - Verificación de cuenta"`) con enlace `${APP_LINK_BASE_URL}/users/verify-redirect?userId=${id}&otp=${otp}` (HTML + texto plano idénticos a `EmailTemplateRenderer.accountVerification`). Si falla Resend -> **`500`** `"No se pudo enviar el correo electrónico"`.
  - Firma JWT con `verified: false`.
- **Respuesta `201`**:
  ```json
  {
    "id": "66f0...",
    "email": "usuario@ejemplo.com",
    "access_token": "<jwt>",
    "verified": false,
    "message": "Usuario registrado. Revisa tu correo electrónico para verificar tu cuenta."
  }
  ```

#### 8. `GET /auth/me` — `@AllowUnverified()`
- **Acceso**: Requiere Bearer JWT válido (permite `verified: false`).
- **Respuesta `200`**:
  ```json
  {
    "id": "66f0...",
    "username": "Froilán",
    "email": "usuario@ejemplo.com"
  }
  ```

#### 9. `GET /auth/verification` — `@AllowUnverified()`
- **Acceso**: Requiere Bearer JWT válido (permite `verified: false`).
- **Lógica**:
  - Busca `user` por `claim.id` (`404 "Usuario no encontrado"` si no existe).
  - Busca en `verificationtokens` por `{ userId: new Types.ObjectId(claim.id) }`. Si existe y `expiresAt > now`, devuelve su `expiresAt` en ISO string; si no, `null`.
- **Respuesta `200`**:
  ```json
  {
    "verified": false,
    "otpExpiresAt": "2026-12-23T15:30:00.000Z"
  }
  ```

#### 10. `POST /auth/verification-otp` — **`@HttpCode(201)`**, `@AllowUnverified()`
- **Acceso**: Requiere Bearer JWT válido (permite `verified: false`).
- **Lógica**:
  - Verifica existencia del usuario en `users` (`404 "Usuario no encontrado"`).
  - Reemplaza el OTP en `verificationtokens` (nuevo código de 6 dígitos, `expiresAt = now + 15 min`) y envía correo de verificación vía Resend.
- **Respuesta `201`**:
  ```json
  {
    "message": "Código de verificación reenviado",
    "expiresAt": "2026-12-23T15:30:00.000Z"
  }
  ```

#### 11. `POST /users/validate-otp` — **`@HttpCode(200)`**, `@Public()`
- **Body (`Zod`)**:
  - `userId`: `z.string()` (validar ObjectId válido; si no es 24-hex válido -> `400 "Identificador no válido"` o `404` si no hay token).
  - `otp`: `z.string({ error: "El código de verificación es obligatorio" }).length(6, "El código debe tener 6 dígitos")`
- **Lógica**:
  - Busca en `verificationtokens` por `{ userId: new Types.ObjectId(userId) }`.
  - Si no existe -> **`404`** `"No se encontró un código de verificación para este usuario"`.
  - Si `token.expiresAt < now` -> borra el documento y responde **`400`** `"El código de verificación ha expirado"`.
  - Compara `otp` de forma **timing-safe** (`timingSafeEqual`); si no coincide -> **`400`** `"El código de verificación es incorrecto"`.
  - Actualiza `users` (`$set: { isActive: true }`), elimina el `VerificationToken` (consumo único). Si el usuario no existe -> **`404`** `"Usuario no encontrado"`.
  - Firma un **nuevo JWT con `verified: true`**.
- **Respuesta `200`**:
  ```json
  {
    "message": "Cuenta verificada exitosamente",
    "id": "66f0...",
    "access_token": "<nuevo_jwt_verificado>",
    "verified": true
  }
  ```

#### 12. `POST /users/reset-password` — **`@HttpCode(200)`**, `@Public()`
- **Body (`Zod`)**: `email: z.email({ error: "El correo electrónico no es válido" })`
- **Lógica**:
  - Busca usuario en `users` por `email.trim()` case-insensitive. Si no existe -> **`404`** `"Correo no encontrado"`.
  - Elimina tokens previos en `passwordresettokens` para `new Types.ObjectId(userId)`, genera 32 bytes aleatorios CSPRNG codificados en hexadecimal (64 caracteres), guarda con `expiresAt = now + 60 min`.
  - Envía correo por Resend (`subject: "MiBohío - Cambiar la contraseña"`) con enlace `${APP_LINK_BASE_URL}/users/change-password-redirect?userId=${userId}&token=${token}`.
- **Respuesta `200`**:
  ```json
  { "message": "Correo de recuperación enviado" }
  ```

#### 13. `POST /users/change-password` — **`@HttpCode(200)`**, `@OptionalAuth()`
- **Body (`Zod`)**:
  - `userId`: `z.string({ error: "Identificador de usuario no válido" }).regex(/^[a-f\d]{24}$/i, "Identificador de usuario no válido").optional()`
  - `token`: `z.string().optional()`
  - `currentPassword`: `z.string().optional()`
  - `newPassword`: `z.string({ error: "La contraseña nueva es obligatoria" }).min(8, "La contraseña nueva debe tener al menos 8 caracteres")`
- **Lógica Dual**:
  - **Caso A — Con usuario autenticado (`request.user` presente)**:
    - Busca usuario por `request.user.id` (`404 "Usuario no encontrado"`).
    - Si falta `currentPassword` -> **`400`** `"La contraseña actual es obligatoria"`.
    - Si `bcrypt.compare(currentPassword, user.password)` es `false` -> **`401`** `"La contraseña actual no es correcta"`.
  - **Caso B — Sin usuario autenticado (`request.user` ausente)**:
    - Si falta `userId` o falta `token` -> **`400`** `"El usuario y el token son obligatorios para cambiar la contraseña"`.
    - Busca usuario por `userId` (`404 "Usuario no encontrado"`).
    - Busca en `passwordresettokens` por `{ userId: new Types.ObjectId(userId), token }` (o hash compatible, ver Sección 7.1).
    - Si no existe -> **`404`** `"Token de recuperación no encontrado"`.
    - Si `expiresAt < now` -> borra token y responde **`400`** `"El token de recuperación ha expirado"`.
    - Borra el token (consumo único).
  - Hashea `newPassword` con `bcrypt` (cost `10`), guarda en `users` ( e invalida cualquier `passwordresettokens` restante del usuario).
- **Respuesta `200`**:
  ```json
  { "message": "Contraseña actualizada exitosamente" }
  ```

---

### 6.4 Módulo `users` (8 endpoints)

#### 14. `GET /users/verify-redirect` — `@Public()`
- **Query**: `userId?: string`, `otp?: string`.
- **Respuesta `200`** (`Content-Type: text/html; charset=utf-8`):
  Construye `deepLink = org.mibohio.app://verify/${encodeURIComponent(userId ?? "undefined")}/code/${encodeURIComponent(otp ?? "undefined")}` y devuelve el HTML puente exacto con `<a href>` y `window.location.href` + `setTimeout(..., 1500)`.

#### 15. `GET /users/change-password-redirect` — `@Public()`
- **Query**: `userId?: string`, `token?: string`.
- **Respuesta `200`** (`Content-Type: text/html; charset=utf-8`):
  Construye `deepLink = org.mibohio.app://change_password?userId=${encodeURIComponent(userId ?? "undefined")}&token=${encodeURIComponent(token ?? "undefined")}` y devuelve el mismo HTML puente.

#### 16. `GET /users/profile`
- **Acceso**: Bearer JWT verificado (`verified !== false`).
- **Lógica**:
  - Carga `User` desde `users` (`404 "Usuario no encontrado"` si no existe; `400 "Identificador no válido"` si el ID no es 24-hex).
  - Ejecuta `user.refreshSubscriptionState(now)`:
    - Si `ADMIN` activo expiró (y no está `CANCELED`), renueva por 1 mes calendario UTC.
    - Si `FREE` no tenía fechas o venció su ventana de 30 días, recalcula ciclo de 30 días anclado a `startedAt ?? createdAt ?? _id.getTimestamp()`.
    - Si `PAID` / `DESTACADO` activo venció (`expiresAt < now`), pasa a `FREE` conservando `subscription.ads`.
    - Si mutó, persiste `subscription` en `users`.
  - Obtiene `included` vía `PlanCapabilitiesLookupPort` -> `CatalogModule` (`planCodeForSubscription('DESTACADO') -> 'PAID'`).
- **Respuesta `200`**:
  ```json
  {
    "id": "66f0...",
    "email": "usuario@ejemplo.com",
    "name": "Froilán",
    "surname": "Pérez",
    "phone": "+5350000000",
    "address": "La Habana",
    "isActive": true,
    "subscription": {
      "plan": "FREE",
      "status": "ACTIVE",
      "startedAt": "2026-12-01T00:00:00.000Z",
      "expiresAt": "2026-12-31T00:00:00.000Z",
      "ads": [],
      "capabilities": {
        "publications": {
          "included": 1,
          "unlimited": false,
          "periodDays": 30,
          "visibleWindowDays": 15
        }
      },
      "eligibleForPush": false
    }
  }
  ```
  *(Nota: Si `name`, `surname`, `phone` o `address` son `undefined`, se omiten del JSON.)*

#### 17. `PATCH /users/profile`
- **Acceso**: Bearer JWT verificado.
- **Body (`Zod`)**: `{ name?: string, surname?: string, phone?: string, address?: string }`.
- **Regla crítica de paridad**: Filtra entradas donde `value !== undefined && value !== ""` (**los strings vacíos `""` se ignoran y NO sobrescriben valores existentes en BD**).
- **Respuesta `200`**: Devuelve el perfil actualizado con la misma estructura exacta de `GET /users/profile`.

#### 18. `GET /users/subscription`
- **Acceso**: Bearer JWT verificado. *(Disparado en cada arranque de la app por `NotificationBloc`.)*
- **Lógica**: Carga usuario, ejecuta `refreshSubscriptionState()` (persistiendo si cambió) y proyecta el objeto `subscription`.
  - `eligibleForPush`: `['DESTACADO', 'PAID', 'ADMIN'].includes(plan) && status === 'ACTIVE' && (!expiresAt || expiresAt >= now)`.
  - `periodDays` y `visibleWindowDays` se incluyen dentro de `capabilities.publications` **únicamente cuando `plan === 'FREE'`**.
- **Respuesta `200`**: Objeto `subscription` idéntico al campo `subscription` de `GET /users/profile`.

#### 19. `POST /users/fcm-token` — **`@HttpCode(200)`**
- **Acceso**: Bearer JWT verificado. *(Disparado en arranque y login.)*
- **Body (`Zod`)**: `token: z.string({ error: "El token de notificaciones es obligatorio" }).min(1, "El token de notificaciones es obligatorio")`
- **Lógica**: Verifica existencia del usuario (`404` si no existe) y añade `token` con `$addToSet: { fcmTokens: token }` (idempotente).
- **Respuesta `200`**:
  ```json
  { "message": "FCM token registrado exitosamente" }
  ```

#### 20. `DELETE /users/fcm-token`
- **Acceso**: Bearer JWT verificado.
- **Body (`Zod`)**: `token: z.string({ error: "El token de notificaciones es obligatorio" }).min(1, "El token de notificaciones es obligatorio")`
- **Lógica**: Verifica existencia del usuario (`404` si no existe) y remueve `token` con `$pull: { fcmTokens: token }` (idempotente).
- **Respuesta `200`**:
  ```json
  { "message": "FCM token removido exitosamente" }
  ```

#### 21. `DELETE /users/account`
- **Acceso**: Bearer JWT verificado.
- **Lógica y Cascada Completa**:
  1. Verifica existencia del usuario (`404 "Usuario no encontrado"`).
  2. Consulta saldo vía `UserCreditBalancePort` (`CreditsModule`): si `balanceCredits > 0` -> **`409`**:
     ```json
     {
       "statusCode": 409,
       "message": "Usa tus créditos Mi Bohío antes de eliminar la cuenta",
       "error": "Conflict"
     }
     ```
     *(La app móvil detecta `statusCode == 409` en `edit_profile_page.dart:471` y muestra el botón "Ver créditos".)*
  3. Ejecuta cascada mediante puertos de salida:
     - Busca `dwellings` con `{ "user.id": userIdString }`, extrae todos los `details[].external_id` únicos no vacíos y los destruye en Cloudinary (`POST /v1_1/<cloud>/image/destroy`, aceptando `"ok"` o `"not found"`).
     - Busca `dwellinglikes` del usuario (`{ userId: userObjectId, dwellingId: { $nin: ownDwellingObjectIds } }`) y decrementa `likesCount` (`$inc: { likesCount: -1 }`) en los anuncios ajenos afectados.
     - Elimina documentos relacionados:
       - `dwellinglikes`: `{ $or: [{ dwellingId: { $in: ownDwellingObjectIds } }, { userId: userObjectId }] }`
       - `dwellingviews`: `{ $or: [{ dwellingId: { $in: ownDwellingObjectIds } }, { userId: userObjectId }] }`
       - `dwellings`: `{ "user.id": userIdString }`
       - `searchpreferences` y `notification_deliveries` (vía `NotificationsModule`): `{ userId: userIdString }`
       - `contactmessages`: `{ "user.id": userIdString }`
       - `verificationtokens` y `passwordresettokens`: `{ userId: userObjectId }`
     - Elimina `users` (`{ _id: userObjectId }`) y `credit_accounts` (`{ userId: userIdString }`).
- **Respuesta `200`**:
  ```json
  { "message": "Cuenta eliminada exitosamente" }
  ```

---

### 6.5 Módulo `credits` — Slice de Lectura de Cuenta (1 endpoint)

#### 22. `GET /me/credit-account`
- **Acceso**: Bearer JWT verificado. *(Disparado al abrir "Mi Cuenta" / `ConfigurationPage`.)*
- **Lógica**: Busca en `credit_accounts` por `{ userId: claim.id }` (tipo `String`). Si no existe documento, devuelve `0`.
- **Respuesta `200`**:
  ```json
  { "balanceCredits": 0 }
  ```

---

### 6.6 Módulo `notifications` — Slice de Lectura de Arranque (2 endpoints)

#### 23. `GET /notifications/deliveries`
- **Acceso**: Bearer JWT verificado. *(Disparado al abrir la app y en "Mi Cuenta".)*
- **Lógica**:
  - Busca en `notification_deliveries` por `{ userId: claim.id }` (tipo `String`) ordenado por **`{ createdAt: -1 }`**.
  - Mapea `_id -> id` y **elimina claves con valor `null`** (`withoutNulls`, p. ej. `readAt: null` y `failureReason: null` no deben viajar como `null` en el JSON).
- **Respuesta `200`**:
  ```json
  {
    "data": [
      {
        "id": "66f1...",
        "userId": "66f0...",
        "searchPreferenceId": "66e9...",
        "period": "MORNING",
        "localDate": "2026-10-20",
        "dwellings": [
          {
            "dwellingId": "66d1...",
            "title": "Casa en Centro",
            "location": "La Habana",
            "price": 1000,
            "currency": "USD"
          }
        ],
        "createdAt": "2026-10-20T12:00:00.000Z",
        "status": "SENT",
        "sentAt": "2026-10-20T12:00:05.000Z"
      }
    ]
  }
  ```

#### 24. `GET /notifications/search-preferences`
- **Acceso**: Bearer JWT verificado. *(Disparado al abrir la app por `NotificationBloc`.)*
- **Lógica**:
  - Busca en `searchpreferences` por `{ userId: claim.id }` (tipo `String`) ordenado por **`{ createdAt: 1 }`**.
  - **Derivación en lectura (sin mutar BD)**: si `doc.status === "ACTIVE"` y `doc.paidExpiresAt < now`, proyecta `status: "EXPIRED"`.
  - Si `doc.notificationWindows` está vacío o no es array con elementos, proyecta por defecto `[{ "period": "MORNING", "startTime": "01:00", "endTime": "11:59" }]`.
  - Garantiza arrays por defecto `provinces: []`, `towns: []`, `categories: []`, mapea `_id -> id` y **elimina claves con valor `null`** (`withoutNulls`).
- **Respuesta `200`**:
  ```json
  {
    "data": [
      {
        "id": "66e9...",
        "userId": "66f0...",
        "provinces": ["La Habana"],
        "towns": [],
        "categories": ["casa"],
        "maxPrice": 25000,
        "currency": "USD",
        "status": "ACTIVE",
        "notificationWindows": [
          { "period": "MORNING", "startTime": "01:00", "endTime": "11:59" }
        ],
        "createdAt": "2026-10-01T10:00:00.000Z"
      }
    ]
  }
  ```

---

### 6.7 Módulo `dwellings` — Listados y Elegibilidad (3 endpoints)

#### 25. `GET /dwellings/list`
- **Acceso**: `@Public()`; el feed inicial no requiere JWT.
- **Uso en Flutter**: `PopularBloc` consume `?page=1&limit=3&popular=true`; `RecientsBloc` consume `?page=1&limit=3&recent=true`.
- **Query (`Zod`)**:
  - `page`: entero `>= 1`, default `1`.
  - `limit`: entero `>= 1`, default `3`.
  - `popular`, `recent`: `"true"` / `"false"` opcionales.
  - `search`, `listingType` (`venta|permuta|ambas`), `price`, `currency`, `provinces` (CSV), `floor`, `amountBedRoom`, `garage`, `telephone`, `internet`, `cesspool`, `yard`, `voltage`, `porch` y `categories` (CSV), opcionales.
- **Filtros compatibles con Deno**:
  - Solo anuncios con `publicationStatus` `ACTIVE` o ausente/null, y `activeUntil` ausente/null o `>= now`.
  - `recent=true` limita `createdAt` a los últimos 7 días; `popular` aplica el booleano exacto.
  - `search` usa búsqueda Mongo `$text` solo si el valor recortado tiene más de 2 caracteres.
  - `listingType=ambas` incluye `venta`, `permuta` y `ambas`; `venta` y `permuta` incluyen además anuncios `ambas`.
  - `price` funciona como máximo inclusivo; `provinces` compara provincia completa sin distinguir mayúsculas; valores `floor` / `amountBedRoom` desde 4 buscan 4 o más.
  - `garage`, `yard` y `porch` filtran `details[].place`; las otras características consultan `features`; `voltage=true` corresponde a `features.meter === "110-220v"`.
- **Paginación**: consulta `dwellings`, calcula el total con los mismos filtros y aplica `skip=(page-1)*limit` / `limit`. Respuesta:
  ```json
  {
    "data": [
      {
        "id": "66f000000000000000000001",
        "location": { "address": "Calle 1", "division": "Centro", "town": "Playa", "province": "La Habana" },
        "contact": { "name": "Froilán", "phone": "+5350000000", "phones": ["+5350000000"] },
        "contacts": [{ "name": "Froilán", "phone": "+5350000000", "phones": ["+5350000000"] }],
        "details": [{ "place": "Sala", "url": "https://images.example/sala.jpg", "public_id": "mibohio/sala" }],
        "features": { "category": "casa", "floor": 1 },
        "listingType": "venta",
        "user": { "id": "66f000000000000000000002", "name": "Propietario", "email": "owner@example.com" },
        "price": 25000,
        "currency": "CUP",
        "likesCount": 0,
        "popular": true,
        "publicationStatus": "ACTIVE",
        "source": "M’Bohio",
        "link": "",
        "viewsCount": 0
      }
    ],
    "total": 1,
    "totalPages": 1,
    "currentPage": 1
  }
  ```
- **Presentación heredada**: convierte `_id` a `id`; normaliza `contact`/`contacts`; usa `CUP` por defecto salvo `permuta`, `ACTIVE` si falta `publicationStatus`, y cero para contadores ausentes. En `details`, no expone `external_id`; lo presenta como `public_id`.

#### 26. `GET /dwellings/my-dwellings`
- **Acceso**: JWT Bearer válido y verificado; sin token responde `401` y un usuario no verificado responde `403 EmailNotVerified`.
- **Uso en Flutter**: `MyDwellingsBloc` obtiene los anuncios propios y pagina el resultado; al activar en lote puede solicitar páginas de hasta 100 anuncios.
- **Query (`Zod`)**: comparte el esquema y los filtros de `GET /dwellings/list`; `page` entero `>= 1` default `1`, `limit` entero `>= 1` default `3`, más filtros opcionales `popular`, `recent`, `search`, `listingType`, `price`, `currency`, `provinces`, `floor`, `amountBedRoom`, `garage`, `telephone`, `internet`, `cesspool`, `yard`, `voltage`, `porch` y `categories`.
- **Aislamiento y alcance del listado**:
  - El backend toma `email` exclusivamente del JWT y consulta `user.email` con coincidencia exacta; nunca acepta el propietario desde query/body.
  - Incluye todos los anuncios del usuario, aunque estén `INACTIVE`, vencidos o importados. Excluye anuncios de otros usuarios y **no** aplica las restricciones de publicación activa/vigencia propias del feed público.
  - Los filtros de búsqueda aplicables se combinan con el propietario; `recent=true` conserva la ventana móvil de 7 días.
- **Respuesta `200`**: mismo envoltorio `{ data, total, totalPages, currentPage }` y misma proyección/presentación de anuncios que `GET /dwellings/list`.
- **Límite de esta fase**: detalle, likes, reportes, creación/edición/borrado y uploads siguen en la fase posterior de Inmuebles.

#### 27. `GET /dwellings/publication-eligibility`
- **Acceso**: JWT Bearer válido y verificado; sin token responde `401` y un usuario no verificado responde `403 EmailNotVerified`.
- **Uso en Flutter**: el flujo de publicación llama `PublicationAccessService` antes de crear el anuncio. Si `covered` es `true`, permite continuar; con `PLAN_LIMIT_REACHED` presenta el add-on del plan, y ante `FREE_COVERAGE_UNAVAILABLE` comunica que no hay cobertura gratuita.
- **Respuesta `200`** (JSON directo; no requiere query ni body):
  ```json
  {
    "covered": false,
    "reason": "FREE_COVERAGE_UNAVAILABLE",
    "included": 1,
    "unlimited": false,
    "addonPrice": 50,
    "addonCurrency": "CUP"
  }
  ```
- **Reglas heredadas**:
  - `included` viene de `catalog_plans.capabilities.publications.included`; `unlimited` es `true` exactamente cuando `included` es `null`.
  - Con plan destacado activo (`DESTACADO`, `PAID` o `ADMIN`), cuenta anuncios `ACTIVE` de origen `FEATURED_PLAN` que no hayan vencido; cubre mientras el total sea menor que `included`, salvo allowance ilimitado.
  - Sin plan destacado activo, requiere `startedAt` y estar dentro de `FREE_PLAN_PUBLICATION_WINDOW_DAYS` (máximo además limitado por `expiresAt`). En esa ventana cuenta todos los anuncios del usuario creados desde `startedAt`; cubre mientras el total sea menor que `included`.
  - Si está cubierto, `reason`, `addonPrice` y `addonCurrency` son `null`. Si no, el reason es `PLAN_LIMIT_REACHED` para plan destacado activo o `FREE_COVERAGE_UNAVAILABLE` en otro caso, y el add-on predeterminado es `50 CUP`.
- **Dependencias hexagonales**: la cuenta de suscripción se obtiene mediante un outbound port y un ACL que consulta casos de uso públicos de `UsersModule`/`CatalogModule`; el adaptador Mongoose de `dwellings` realiza solo los conteos de anuncios.

---

## 7. Análisis de Problemas Actuales y Mejoras Arquitectónicas / de Seguridad

### 7.1 Mejoras 100 % Compatibles (APLICAR YA en esta implementación)

Estas mejoras corrigen vulnerabilidades y defectos reales detectados en `mi_bohio_deno_api` **sin alterar ningún contrato de request/response esperado por la app móvil**:

1. **Bug de duplicidad por mayúsculas/minúsculas en `POST /auth/register` y `.trim()` silencioso en contraseñas**:
   - *Problema actual en Deno*: `login` y `reset-password` buscan `email` con regex case-insensitive, pero `register` hacía `models.User.exists({ email })` con coincidencia exacta y guardaba el email sin normalizar, permitiendo crear `User@mail.com` aunque `user@mail.com` ya existiera. Además, `registerInput` aplicaba `.trim()` a `password`, mutando contraseñas con espacios sin que `login` hiciera `.trim()`.
   - *Solución*: En `RegisterUserUseCase`, normalizar `email.trim().toLowerCase()` al validar unicidad (case-insensitive + captura de error `11000` de índice único devolviendo `409 "Correo en uso"`) y al persistir; **no hacer `.trim()` sobre `password`** (solo validar longitud mínima no vacía).
2. **Protección contra ataques de tiempo (Timing Side-Channel) en Login y OTP**:
   - *Problema actual en Deno*: `login` retorna inmediatamente cuando `!user` (~1 ms) frente a ~80–150 ms de `bcrypt.compare` cuando el correo existe; `validateOtp` compara el código con `!==`.
   - *Solución*: En `BcryptPasswordHasherAdapter`, mantener un hash bcrypt dummy precalculado y ejecutar `bcrypt.compare(password, dummyHash)` cuando el correo no existe antes de lanzar `UserNotFoundError` (conservando el `404` que `AuthBloc` espera, pero igualando tiempos de respuesta). En `VerificationToken` y `PasswordResetToken`, comparar valores con `node:crypto` `timingSafeEqual`.
3. **Rate Limiting (`@nestjs/throttler`) y protección anti-fuerza bruta en OTP de 6 dígitos**:
   - *Problema actual en Deno*: Cero límite de intentos sobre `/users/validate-otp` (un código numérico de 6 dígitos tiene solo $10^6$ combinaciones), `/auth/login`, `/auth/register`, `/auth/verification-otp` y `/users/reset-password`.
   - *Solución*:
     - Configurar `@nestjs/throttler` con límite general holgado para lecturas de arranque y límites estrictos por ruta en endpoints sensibles (p. ej. `validate-otp`: 10 req/min por IP; `login`/`register`: 15 req/min; `verification-otp`/`reset-password`: 5 req/min).
     - Añadir contador opcional `failedAttempts` en `verificationtokens` (campo extra tolerado sin romper esquema): al alcanzar 5 intentos fallidos sobre el mismo OTP, eliminar el token para obligar a solicitar uno nuevo (`404`/`400`), neutralizando ataques distribuidos.
4. **Hash de tokens de recuperación en reposo con transición suave**:
   - *Problema actual en Deno*: `passwordresettokens` guarda el token en texto plano en MongoDB.
   - *Solución compatible con cutover*: Guardar `tokenHash: sha256(token)` (o almacenar el hash SHA-256 en `token` con prefijo `sha256:` y al validar buscar tanto `{ token: "sha256:" + hash }` como `{ token: rawToken }`). Así los tokens emitidos en la última hora antes del cambio de tráfico desde Deno siguen funcionando y ningún token nuevo queda en texto plano en BD.
5. **Optimización y limpieza completa en `DELETE /users/account`**:
   - *Problema actual en Deno*: Ejecuta N `updateOne` secuenciales en un bucle `for` para restar `likesCount`, destruye imágenes de Cloudinary una por una sin paralelismo acotado, y deja huérfanos documentos en `notification_deliveries` y `dwellingviews`.
   - *Solución*:
     - Reemplazar el bucle de likes por un único `Dwelling.updateMany({ _id: { $in: likedDwellingIds }, likesCount: { $gt: 0 } }, { $inc: { likesCount: -1 } })`.
     - Ejecutar borrados de Cloudinary con concurrencia acotada (p. ej. lotes de 3–5).
     - Incluir `notification_deliveries` y `dwellingviews` del usuario en la limpieza en cascada.
6. **Caché en memoria corta para Catálogos Públicos y `planAllowance`**:
   - *Problema actual*: Cada apertura de la app móvil dispara 4 consultas a `catalog_*` más una consulta adicional a `catalog_plans` dentro de `GET /users/subscription` y otra en `GET /users/profile`.
   - *Solución*: Cachear lecturas de `catalog_*` en el adaptador o con `@nestjs/cache-manager` (TTL corto de 60 s en memoria), reduciendo drásticamente la carga sobre MongoDB en horas pico sin afectar frescura.
7. **Health/Readiness (`@nestjs/terminus`) y Graceful Shutdown**:
   - Exponer `GET /health` (liveness puro, `@Public()`, `@SkipThrottle()`) y `GET /ready` (ping a MongoDB) excluidos de trazas en `ObserveModule` (`http: { ignore: ['/health', '/ready'] }`), y activar `app.enableShutdownHooks()` en `configure-app.ts`.

### 7.2 Mejoras Futuras (NO aplicar unilateralmente aún — requieren coordinar nueva versión móvil)

Dejar documentadas para una fase posterior coordinada con Flutter:

1. **Evitar 3 llamadas `401` en frío cuando el usuario no ha iniciado sesión**: `NotificationBloc._bootstrap()` en Flutter llama a `deliveries`, `subscription` y `search-preferences` sin comprobar `AuthSessionService.instance.hasSession`. Corregirlo en Flutter ahorrará 3 peticiones inútiles por cada apertura anónima.
2. **Endpoint agregado de arranque (`GET /mobile/bootstrap`)**: Unificar `app-version` + los 4 catálogos + estado opcional de sesión/suscripción en una sola respuesta reduciría de ~8 llamadas HTTP a 1 en el arranque (gran impacto en redes móviles con alta latencia en Cuba).
3. **Refresh Tokens rotativos + Access Tokens cortos (15 min)**: Hoy la app guarda un único JWT de 24 h en `SharedPreferences` (debería migrar a `flutter_secure_storage` + `POST /auth/refresh` y `POST /auth/logout` con revocación).
4. **Mitigación completa de enumeración de cuentas**: Unificar `404` y `401` en `/auth/login` y responder siempre `200` genérico en `/users/reset-password` requiere ajustar primero los mensajes que `AuthBloc` y `ForgotPasswordBloc` muestran en Flutter.
5. **Unificar longitud mínima de contraseña en registro**: El formulario móvil exige ≥ 8 caracteres en registro, login y cambio de contraseña, pero `POST /auth/register` aún acepta `min(5)` por compatibilidad hacia atrás.

---

## 8. Variables de Entorno Requeridas (`src/shared/infrastructure/config/env.schema.ts`)

Validar al arranque con `@nestjs/config` + Zod:

| Variable | Regla / Default | Uso |
| --- | --- | --- |
| `PORT` | `z.coerce.number().int().positive().default(3000)` | Puerto HTTP |
| `NODE_ENV` | `z.enum(['development', 'test', 'production']).default('development')` | Entorno |
| `MONGODB_URI` | `z.string().min(1)` | Conexión MongoDB |
| `JWT_SECRET` | `z.string().min(1)` | Secreto HS256 de usuarios móviles |
| `CORS_ORIGINS` | `z.string().default('')` | Orígenes extra separados por coma |
| `APP_LINK_BASE_URL` | `z.string().url().default('https://mibohio.org')` | Base URL para enlaces en correos de OTP y reset |
| `RESEND_API_KEY` | `z.string().optional()` | API Key de Resend (requerida al enviar correos) |
| `RESEND_API_BASE_URL` | `z.string().url().default('https://api.resend.com')` | Base URL de Resend (permite mock local en tests) |
| `EMAIL_FROM` | `z.string().default('onboarding@resend.dev')` | Remitente (`MiBohío <EMAIL_FROM>`) |
| `CLOUDINARY_CLOUD_NAME` | `z.string().optional()` | Requerido al destruir imágenes en `DELETE /users/account` |
| `CLOUDINARY_API_KEY` | `z.string().optional()` | Credencial Cloudinary |
| `CLOUDINARY_API_SECRET` | `z.string().optional()` | Credencial Cloudinary |
| `CLOUDINARY_API_BASE_URL` | `z.string().url().default('https://api.cloudinary.com')` | Base URL Cloudinary (permite mock local en tests) |
| `FREE_PLAN_ACTIVE_DAYS` | Entero positivo con fallback seguro a `30` si vacío/inválido | `capabilities.publications.periodDays` en plan `FREE` |
| `FREE_PLAN_PUBLICATION_WINDOW_DAYS` | Entero positivo con fallback seguro a `15` si vacío/inválido | `capabilities.publications.visibleWindowDays` en plan `FREE` |
| `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` | `z.string().optional()` | Telemetría NestJS Observe |

---

## 9. Secuencia de Ejecución Paso a Paso (Orden de Implementación)

Ejecuta la implementación en estas **9 etapas incrementales**, verificando compilación y tests al cierre de cada una:

> Estado actualizado el 2026-12-25: etapa 1 **parcial**; etapa 2 **completa**; etapa 3 **completa (feed público, listado propio y elegibilidad de publicación)**; etapa 4 **completa (currencies, locations, plans, roof-options y lookup interno de capacidades)**; etapa 5 **parcial (GET de notificaciones implementados; créditos y limpieza pendientes)**; etapa 6 **parcial (perfil, suscripción y contraseña implementados; FCM, borrado y redirects pendientes)**; etapa 7 **parcial (login, registro, estado OTP y flujos de contraseña/verificación)**; etapa 8 **parcial (e2e de los endpoints implementados)**; etapa 9 **verificada para el alcance implementado**, no para la Fase 1 completa.

### Etapa 1 — Dependencias Base y Shared Kernel (`src/shared/`)
1. Instalar paquetes necesarios:
   - `@nestjs/config`, `@nestjs/mongoose`, `mongoose`, `@nestjs/throttler`, `@nestjs/terminus`, `zod`, `jose`, `bcryptjs` y `@types/bcryptjs` (y `mongodb-memory-server` como `devDependency` si no hay MongoDB local para tests de integración/e2e aislados por fichero).
2. Implementar `DomainError`, `MongoId` VO, `env.schema.ts` + `AppConfigModule`, `DatabaseModule`, decoradores HTTP (`@Public`, `@AllowUnverified`, `@OptionalAuth`, `@CurrentUser`), `DomainExceptionFilter` (`APP_FILTER`), `ZodValidationPipe` y `configureApp(app)`.
3. Añadir `HealthModule` (`/health` y `/ready`).

### Etapa 2 — Módulo `mobile-app-version`
1. Implementar `AppVersionPolicy` en `domain/` con todas sus invariantes (`x.y.z`, builds enteros positivos, `minimumSupported.build <= latest.build`, `https://`).
2. Implementar `GetAppVersionPolicyUseCase`, adaptador Mongoose sobre `mobile_app_version_policies` y controlador `GET /mobile/app-version` con `Cache-Control: no-store`.
3. Tests unitarios de dominio/use-case + test e2e de política inexistente (`enabled: false`), deshabilitada y activa (verificando ausencia de `updatedBy`).

### Etapa 3 — Módulo `dwellings` (listados y elegibilidad)
1. Implementar `DwellingListing` y `DwellingListingPersistenceMapper` para rehidratar anuncios existentes y conservar la presentación heredada de contactos, valores por defecto y `details[].external_id -> public_id`.
2. Implementar los listados `GET /dwellings/list` y `GET /dwellings/my-dwellings`, más `GET /dwellings/publication-eligibility` con política de dominio, puertos de cuenta/conteo, ACL hacia `UsersModule`/`CatalogModule` y adaptador Mongoose.
3. Validar `page`/`limit` con defaults `1`/`3`; mantener filtros Deno en ambos listados. El feed público limita a anuncios activos/no vencidos; el listado propio filtra por el email del JWT e incluye estados inactivos/vencidos. Elegibilidad conserva ventanas, allowance y conteos del backend Deno.
4. Tests de dominio/use-case/filtros y e2e para feeds, ownership, estados de publicación, paginación, elegibilidad gratuita/destacada, autenticación verificada y validación de query. No incluir en esta etapa detalle ni operaciones de escritura.

### Etapa 4 — Módulo `catalog`
1. Implementar entidades puras y reglas de `publicationAllowance` / `planCodeForSubscription`.
2. Implementar los 4 casos de uso públicos + `GetPlanPublicationCapabilitiesUseCase` (exportado en `CatalogModule`); los cuatro endpoints de catálogo están implementados.
3. Implementar adaptadores Mongoose y `CatalogController` para `currencies`, `locations`, `roof-options` y `plans`.
4. Tests unitarios + e2e cubren currencies (orden, proyección e inclusión de deshabilitadas), filtros/orden/defaults de locations, visibilidad/orden y omisión de `price`/`currency` en plans, y filtrado/orden/agrupación de roof-options.

### Etapa 5 — Módulos `credits` (slice de lectura) y `notifications` (slice de lectura + limpieza)
1. Implementar `GET /me/credit-account` (`{ balanceCredits }`, `0` por defecto). `CreditsModule` ya provee los casos de uso internos para consultar saldo y eliminar la cuenta durante el borrado de usuario.
2. Implementar `NotificationsModule` con `GET /notifications/deliveries` (`createdAt: -1`, `withoutNulls`), `GET /notifications/search-preferences` (`createdAt: 1`, derivación `EXPIRED` sin escritura, `notificationWindows` por defecto, `withoutNulls`) y `DeleteUserNotificationDataUseCase` exportado.
3. Tests unitarios y de integración/e2e para ambos módulos.

### Etapa 6 — Módulo `users`
1. Implementar agregado `User` y `UserSubscription` en `domain/` con toda la máquina de estados de `refreshSubscriptionState()` (`FREE` cada 30 días, `ADMIN` auto-renovable cada mes salvo `CANCELED`, caída de `PAID`/`DESTACADO` vencido a `FREE` preservando `ads`).
2. Los casos de uso de perfil, suscripción, FCM y borrado en cascada están implementados. El borrado verifica créditos, limpia datos de Users/Auth/Notifications/Dwellings y los recursos de Cloudinary mediante ACLs y puertos.
3. Implementar adaptadores Mongoose (`users`), ACLs hacia `CatalogModule`, `CreditsModule` y `NotificationsModule`, integración Cloudinary y controladores de perfil, redirects y cuenta. Los contratos implementados tienen cobertura unitaria/e2e, incluyendo bloqueo `409` y cascada.
4. Completar la cobertura de `User.refreshSubscriptionState` y las pruebas restantes del plan. La eliminación de cuenta ya tiene pruebas e2e de saldo positivo, cascada de colecciones, destrucción de imágenes y ajuste de `likesCount`.

### Etapa 7 — Módulo `auth` y `JwtAuthGuard` Global
1. Implementar entidades `VerificationToken` y `PasswordResetToken`, errores de dominio (`EmailNotVerified` -> 403, `InvalidCredentials` -> 401, etc.). Ambas entidades y los errores de verificación/recuperación están implementados.
2. Implementar los 8 casos de uso (`login`, `register`, `me`, `verification`, `verification-otp`, `validate-otp`, `reset-password`, `change-password` dual). Todos excepto `me` están implementados.
3. Implementar `JoseTokenServiceAdapter` (`HS256`, `1d`, compatibilidad con tokens sin `verified`), `BcryptPasswordHasherAdapter` (con `dummyVerify`), `EmailTemplateRenderer` + `ResendAuthEmailAdapter`, repositorios Mongoose (`verificationtokens`, `passwordresettokens`), `JwtAuthGuard` (`APP_GUARD`), `AuthController` y `UserCredentialsController`.
4. Configurar `@nestjs/throttler` con límites diferenciados para rutas públicas de autenticación/OTP.

### Etapa 8 — Suite E2E de Paridad de Arranque Móvil
Crear tests e2e con Supertest + MongoDB aislado por fichero + servidores HTTP locales simulando Resend y Cloudinary que verifiquen extremo a extremo:
1. **Simulación completa de arranque frío móvil**: `GET /mobile/app-version`, `GET /catalog/*`, feeds popular/reciente de `GET /dwellings/list`, sesión heredada sin claim `verified` -> `GET /auth/verification`, sesión con `verified: false` recibiendo `403 { error: "EmailNotVerified" }` en `/users/subscription`, `/notifications/deliveries`, `/notifications/search-preferences` y `/users/fcm-token`, mientras `/auth/me` y `/auth/verification` responden `200`.
2. **Ciclo completo de registro -> correo OTP -> `GET /users/verify-redirect` -> `POST /users/validate-otp` -> nuevo JWT verificado -> `GET /users/profile` -> `PATCH /users/profile` -> `GET /me/credit-account`**.
3. **Ciclo completo de contraseñas**: `POST /users/reset-password` (case-insensitive, captura enlace en Resend mock), `POST /users/change-password` por token (inexistente `404`, expirado `400`, válido `200`, reuso `404`) y `POST /users/change-password` autenticado (`400` sin actual, `401` actual incorrecta, `200` válida + login exitoso).
4. **Borrado de cuenta**: bloqueo `409` con `balanceCredits > 0` y éxito `200` con `balanceCredits == 0` verificando destrucción en Cloudinary mock, descuento de `likesCount` en anuncios ajenos y limpieza de todas las colecciones.

### Etapa 9 — Verificación Final de Calidad y Reglas Hexagonales
Antes de dar por terminada la implementación, ejecutar y comprobar que todo pasa en verde:
- Auditoría de imports: ningún archivo en `src/**/domain/**` importa `@nestjs/*`, `mongoose` o `zod`; ningún archivo en `src/**/application/**` importa `HttpException`, `mongoose`, `express` ni archivos de `infrastructure/`.
- `npm run lint`
- `npm test`
- `npm run test:e2e`
- `npm run build`
