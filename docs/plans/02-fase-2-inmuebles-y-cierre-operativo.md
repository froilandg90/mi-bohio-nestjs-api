# Plan de Implementación — Fase 2: Inmuebles y Cierre Operativo

> **Estado:** alcance principal implementado en NestJS; los pendientes restantes se trasladan a la Fase 3.
> **Actualizado:** 2026-12-26.
> **Objetivo:** cerrar la base operativa y migrar a NestJS el slice de Inmuebles de usuario, preservando los contratos heredados de Deno.

---

## 1. Decisiones de alcance

### Alcance implementado

1. Endpoint de créditos trasladado desde Fase 1:
   - `GET /me/credit-account`
2. Base operativa:
   - `GET /health`
   - `GET /ready`
   - Graceful shutdown.
3. Slice de Inmuebles para usuarios:
   - Detalle, vistas, likes y reportes.
   - Crear, editar y borrar anuncios.
   - Activar y desactivar anuncios.
   - Carga y destrucción de imágenes de Cloudinary dentro de crear/editar/borrar.
4. Pruebas unitarias y e2e para el comportamiento implementado.

### Trasladado a la Fase 3

- `GET /auth/me`.
- `PATCH /dwellings/:id/publication-status`.
- Despliegue controlado y verificación de los índices únicos para likes y vistas.
- Auditoría de paridad que todavía falte entre contratos Deno y respuestas NestJS.
- Smoke test de Cloudinary contra una configuración real en ambiente controlado.
- Cartera completa de créditos, compras, recargas, pagos Wallet y métodos de pago.
- Operaciones de escritura y detalle de notificaciones, y `POST /contact-us`.

El inventario de rutas móviles es una referencia de contratos para la API. Esta planificación no incluye cambios en Flutter ni cambiar su URL base.

---

## 2. Estado actual y límites de la migración

- NestJS implementa `GET /health`, `GET /ready` y graceful shutdown.
- NestJS implementa `GET /me/credit-account`.
- NestJS implementa el slice de Inmuebles incluido: listados, detalle, elegibilidad, likes, reportes, creación, edición, borrado, activación y desactivación.
- El borrado de anuncios limpia likes/vistas asociados y conserva los reportes como auditoría.
- NestJS implementa los GET de notificaciones de arranque: `GET /notifications/deliveries` y `GET /notifications/search-preferences`.
- `DwellingListing` en NestJS es una proyección de lectura. No es todavía un agregado de escritura.
- La configuración de Dwellings de NestJS y Deno usa esquemas permisivos (`strict: false`) para conservar campos históricos.
- `GET /auth/me` no está implementado en NestJS; se conserva como pendiente de paridad para la Fase 3.
- `PATCH /dwellings/:id/publication-status` no está implementado en NestJS; se conserva por compatibilidad con el contrato Deno aunque no se encontró un consumidor móvil actual.
- Los schemas declaran los índices únicos de `dwellinglikes` y `dwellingviews`, pero `autoIndex` está desactivado; falta el despliegue/verificación controlados.
- Faltan la revisión final de paridad HTTP y el smoke test real de Cloudinary.
- La Fase 3 también cubrirá otras operaciones de API que la app móvil consume y que aún no ofrece NestJS. El detalle está en [el plan de Fase 3](03-fase-3-creditos-notificaciones-y-cierre.md).

---

## 3. Contratos HTTP implementados y compatibilidad diferida

### 3.1 Endpoint de cuenta trasladado de Fase 1

#### `GET /me/credit-account`

- **Acceso:** Bearer JWT verificado.
- **Lógica:** consultar por `userId` tipo `String`; si no hay cuenta, saldo `0`.
- **Respuesta `200`:**

  ```json
  { "balanceCredits": 0 }
  ```

- **Estado:** implementado. Este endpoint solo da el saldo; movimientos, compras, recargas y pagos forman parte de la Fase 3.

`GET /auth/me` queda fuera del cierre implementado de esta fase y se planifica en la Fase 3.

### 3.2 Detalle, vistas, likes y reportes

#### `GET /dwellings/{id}`

- Auth opcional; anuncios publicados accesibles públicamente.
- Anuncio no publicado:
  - anónimo: `404`;
  - otro usuario autenticado: `403`;
  - propietario: `200`.
- Una vista de usuario autenticado incrementa `viewsCount` como máximo una vez por anuncio y usuario. La vista anónima no se persiste.
- Respuesta: objeto de anuncio plano compatible con `DwellingModel`.
- Mantener `details[].public_id` en la respuesta; no exponer `external_id`.

#### `GET /dwellings/{id}/like` y `POST /dwellings/{id}/like`

- Requieren sesión verificada.
- GET devuelve `{ liked, likesCount }` con `200`.
- POST conserva el contrato heredado de **toggle**: invierte el estado del usuario y devuelve `{ liked, likesCount }` con `201`.
- El POST toggle no es idempotente por diseño: dos solicitudes cambian dos veces el estado. Se debe controlar la duplicidad concurrente en persistencia sin cambiar la forma HTTP.

#### `POST /dwellings/{id}/report`

- Requiere sesión verificada.
- Body:
  - `reason`: `ESTAFA`, `LINK EXTERNO NO EXISTE`, `NO DISPONIBLE` u `OTROS`.
  - `description`: opcional, máximo 1000 caracteres.
- Respuesta `201`: `{ id, dwellingId, dwellingOwner, reporter, reason, description?, createdAt }`.
- Razón o payload inválido: `400`.

### 3.3 Ciclo de vida y archivos

#### `POST /dwellings/create`

- Requiere sesión verificada.
- Acepta `application/json` y `multipart/form-data`.
- Campos heredados incluyen `location`, `contact`/`contacts`, `details`, `features`, `roof`, `listingType`, `price`, `currency`, `exchangeRequirements`, `source` y `link`.
- El multipart usa `files` y notación con corchetes para reconstruir estructuras anidadas/listas.
- Hasta 5 fotos por anuncio; solo JPG, PNG y WEBP; máximo 5 MB por foto.
- Los archivos se asocian a `details` por el orden recibido.
- Respuesta `201`: anuncio completo.

#### `PATCH /dwellings/{id}`

- Requiere sesión verificada y propiedad comprobada a partir del usuario autenticado; no aceptar propietario desde el body.
- Edición parcial en JSON o multipart; respuesta `200` con el anuncio completo.
- Mantener el marcador `"null"` que Flutter envía para retirar precio/moneda cuando corresponda.
- Al reemplazar imágenes, mantener la traducción entre `public_id` HTTP y `external_id` persistido.

#### `DELETE /dwellings/{id}`

- Requiere sesión verificada y propietario del anuncio.
- Destruir las imágenes propias del anuncio en Cloudinary y eliminar el documento.
- Respuesta `200`:

  ```json
  { "message": "Vivienda eliminada correctamente" }
  ```

- Inexistente: `404`; usuario no propietario: `403`.

#### Publicación

- `PATCH /dwellings/{id}/activate`: respuesta `200` con anuncio completo. Recalcular elegibilidad en el servidor; no confiar en el GET previo. Si el plan no permite activar el anuncio, mantener el error `400` heredado.
- `PATCH /dwellings/{id}/deactivate`: respuesta `200` con anuncio completo.
- `PATCH /dwellings/{id}/publication-status`: pendiente y trasladado a la Fase 3; preservar el body, los estados admitidos y los errores del contrato Deno.
- No habilitar un beneficio de add-on ni descontar créditos en estos casos de uso mientras las compras estén fuera de alcance.

### 3.4 Health y readiness

- `GET /health`: liveness puro, público y excluido del rate limiting.
- `GET /ready`: readiness ligada al ping de MongoDB.
- Excluir ambas rutas de trazas de Observe.
- Activar `app.enableShutdownHooks()` en la configuración común de la app.

---

## 4. Reglas de dominio y persistencia que se deben preservar

### 4.1 Modelo y mapeo

- Crear un modelo/aggregate de escritura para `Dwelling`; no sobrecargar `DwellingListing` como entidad de comandos.
- Proveer `create()` para validar anuncios nuevos y `reconstitute()` para anuncios ya persistidos.
- Mantener un mapper dedicado entre documento Mongo, dominio y respuesta HTTP.
- Preservar campos heredados que no formen parte del formulario actual; la colección permite campos adicionales.
- `dwellings._id` es `ObjectId`; `dwellings.user.id` es `String` de 24 caracteres.
- `details[].external_id` es el identificador de almacenamiento de Cloudinary; la API expone `public_id`.
- Mantener los defaults y compatibilidad del presentador: `contact`/`contacts`, moneda, estado de publicación y contadores.

### 4.2 Invariantes de anuncio

Portar y probar las reglas del dominio Deno:

- Normalizar contactos y teléfonos; al menos un contacto; para fuente Mi Bohío, cada contacto debe tener teléfono.
- Fuente externa requiere enlace válido `http(s)`; fuente Mi Bohío no usa link externo.
- Validar monedas habilitadas en `CatalogModule`.
- Validar materiales y condiciones de techo habilitados en `CatalogModule`; respetar las invariantes de composición del techo.
- Para `permuta`, omitir precio/moneda según el contrato; para `venta`, mantener los campos requeridos.
- Limpiar `exchangeRequirements` cuando el tipo es `venta`.
- Calcular elegibilidad en el servidor al crear/activar; respetar límites FREE/PAID/ADMIN, vigencias y los contadores heredados.
- El GET `publication-eligibility` existente es informativo, no autorización suficiente para una escritura concurrente.

### 4.3 Interacciones e índices

- `dwellinglikes` y `dwellingviews` almacenan `dwellingId` y `userId` como `ObjectId`.
- El contrato Deno declara unicidad compuesta `(dwellingId, userId)` para ambas interacciones.
- Con `autoIndex: false`, crear/verificar índices mediante migración o procedimiento controlado; no depender de auto-creación al arrancar.
- Probar interacciones concurrentes para evitar likes duplicados, contadores incorrectos o vistas repetidas.
- `dwelling_reports` está en `dwelling_reports`; en el contrato Deno `dwellingId` se persiste como `String`. Confirmar y mantener ese tipo durante el mapeo.

### 4.4 Integración con Cloudinary

- Usar un outbound port para upload/destroy; ningún Use Case debe llamar directamente `fetch` o Cloudinary.
- Eliminar imagen en Cloudinary debe aceptar `ok` y `not found` como resultado ya satisfecho; fallos reales se traducen a error de dominio semántico.
- Definir compensación ante fallo parcial:
  - si una subida se completó pero el guardado Mongo falla, limpiar las imágenes nuevas;
  - no perder imágenes aún referenciadas si falla la edición o eliminación.
- Usar mocks HTTP locales para comprobar URL, autenticación, multipart, orden y respuestas de Cloudinary.

### 4.5 Propiedad y datos relacionados al borrar anuncios

- Las rutas mutantes de usuario requieren JWT verificado, salvo el detalle público con auth opcional.
- Propietario se determina con el claim/email del JWT y el documento; nunca confiar en `user.id` enviado por cliente.
- **Política aplicada al borrado:** eliminar likes y vistas huérfanos y conservar reportes como auditoría, sin cambiar el contrato HTTP.

---

## 5. Arquitectura modular obligatoria

Implementar dentro de `src/modules/dwellings/` y seguir `AGENTS.md` y las skills hexagonales:

- `domain/`: agregado de escritura, Value Objects/reglas necesarias y errores de dominio; TypeScript puro.
- `application/`: un Use Case por operación; puertos `Symbol` + interfaces para persistencia, Cloudinary, cuenta/plan y lookups de catálogo.
- `infrastructure/adapters/in/http/`: schemas/DTOs para query, path, JSON y multipart; controllers delgados, cada uno invoca un Use Case.
- `infrastructure/adapters/out/persistence/`: modelos de likes/vistas/reportes, repositorios y mappers.
- `infrastructure/adapters/out/cloudinary/`: upload y destroy implementando el puerto.
- Comunicación con Users/Catalog mediante casos de uso exportados y ACLs; no consultar directamente colecciones de otros módulos.
- Los imports relativos terminan en `.js`; importar interfaces de puertos con `import type`.
- Los módulos exportan solo casos de uso públicos, nunca adaptadores o entidades ORM.

Para `/auth/me`, crear un Use Case de lectura de la identidad autenticada que proyecte los claims permitidos; no consultar ni devolver el JWT completo. Para `/me/credit-account`, reutilizar `GetUserCreditBalanceUseCase` y exponerlo desde el módulo Credits. No copiar repositorios ni acceder desde Users/Dwellings a tablas de Credits.

---

## 6. Secuencia de implementación y cierre

### Etapa 0 — Contrato de paridad (cierre pendiente)

1. Mantener como fuentes de verdad:
   - Deno: `src/routes/auth.ts`, `src/routes/internal-credit.ts`, `src/routes/dwellings.ts`, `src/routes/dwelling-write.ts`, `src/routes/cloudinary.ts`, `src/route-guards.ts`.
   - Flutter: `lib/repository/api_provider.dart`, `lib/data/models/dwelling_model.dart`, páginas/blocs de detalle, likes, reportes, mis anuncios y formulario de anuncio.
2. Congelar por operación request, response, status, auth, errores, persistencia, efectos externos y caller Flutter.
3. La política de borrado quedó definida e implementada: eliminar likes/vistas y conservar reportes.
4. Completar la comparación de paridad que falte; el cierre de esta auditoría pasa a la Fase 3.

### Etapa 1 — Operaciones compartidas y endpoints trasladados (parcial; pendientes a Fase 3)

1. Implementados `/health`, `/ready` y graceful shutdown.
2. Implementado `GET /me/credit-account`; `GET /auth/me` queda pendiente para la Fase 3.
3. Conservar en la Fase 3 las pruebas de contrato faltantes y actualizar Swagger/OpenAPI al implementar `/auth/me`.

### Etapa 2 — Modelo y adaptadores de Inmuebles (implementada)

1. Definir el agregado de escritura y sus invariantes sin romper la proyección de lectura ya existente.
2. Implementar mappers y repositorios para anuncios, likes, vistas y reportes.
3. Definidos los índices en schemas; su despliegue y verificación controlados quedan pendientes para la Fase 3.
4. Implementar puertos/adaptadores para catálogo, cuenta/suscripción y Cloudinary.

### Etapa 3 — Detalle e interacciones (implementada)

1. `GET /dwellings/{id}` y persistencia de vistas únicas.
2. GET/POST de likes, conservando el toggle y la respuesta heredada.
3. POST de reportes y validación del enum/description.

### Etapa 4 — Escritura, imágenes y publicación (parcial; cierre en Fase 3)

1. POST create con JSON/multipart, validación, cobertura y carga Cloudinary.
2. PATCH edit parcial, incluyendo borrado de precio, reemplazo de imágenes y compensación de fallos.
3. Implementados PATCH activate/deactivate. `PATCH publication-status` queda pendiente para la Fase 3.
4. DELETE con Cloudinary, persistencia y política aprobada para likes/vistas/reportes.
5. El smoke test real de Cloudinary queda pendiente para la Fase 3.

### Etapa 5 — Verificación y liberación (cierre pendiente)

1. Las suites actuales pasan; quedan pruebas de paridad específicas y validación de producción controlada.
2. Lint, unit tests, e2e, build y auditoría de límites hexagonales pasaron para la implementación actual.
3. Hacer el smoke test con Cloudinary real solo en ambiente controlado; no imprimir credenciales.
4. Desplegar y verificar índices únicos según `docs/runbooks/dwelling-interaction-indexes.md`.
5. Los cambios de URL base o de Flutter no forman parte del alcance de esta fase ni de la Fase 3.

---

## 7. Matriz mínima de pruebas

### Auth y crédito trasladados

- `/me/credit-account`: saldo existente, inexistente → `0`, usuario no verificado y anónimo (implementado y cubierto).
- `/auth/me`: JWT ausente/inválido, JWT no verificado, token heredado sin claim `verified`, forma exacta de respuesta (pendiente a Fase 3).

### Detalle

- Anuncio activo anónimo → `200`, sin vista.
- Usuario autenticado → vista única; segunda lectura del mismo usuario no incrementa.
- Inactivo anónimo → `404`; inactivo de otro usuario → `403`; inactivo propio → `200`.
- ID malformado → `400`; ID válido inexistente → `404`.
- Anuncio importado conserva URL externa y no inventa `public_id`.

### Likes y reportes

- Like sin auth → `401`; GET informa estado; dos POST alternan `true/false` y mantienen el contador.
- Concurrencia y unicidad de interacción.
- Reporte válido → `201` con shape exacta y persistencia; razón inválida/ID inválido → `400`.

### Crear, editar, publicar y borrar

- Owner y no-owner; ID inválido/inexistente; JWT ausente/no verificado.
- JSON y multipart con estructuras anidadas de Flutter.
- Número/orden/formato/límite de imágenes; errores Cloudinary; compensación tras fallo Mongo.
- Reglas de contactos, techo, moneda, permuta y fuente externa.
- FREE dentro/fuera de ventana, límite de publicaciones, PAID/ADMIN, vigencia de anuncio.
- Crear sin cobertura conserva estado `INACTIVE`; compra de add-on queda fuera de esta fase.
- La edición conserva campos no enviados y respeta `"null"` para retirar precio/moneda.
- Eliminar solo propietario, limpieza de imágenes y política aplicada de registros relacionados.
- `PATCH publication-status`: estados admitidos, propiedad y respuestas del contrato Deno (pendiente a Fase 3).

### Pruebas de referencia existentes

- Deno: `tests/dwelling_detail_integration_test.ts`, `tests/my_dwellings_integration_test.ts`, `tests/contracts_test.ts`.
- Flutter: `test/details_like_auth_test.dart`, `test/api_provider_dwelling_publication_test.dart`, `test/my_dwellings_bloc_test.dart`, `test/add_dwelling_bloc_test.dart`, `test/dwelling_report_action_test.dart`.
- NestJS: sumar cobertura equivalente en Supertest y conservar tests de dominio/use cases/adaptadores según `hexagonal-testing`.

---

## 8. Pendientes trasladados y fuera de alcance

- `GET /auth/me`, `PATCH /dwellings/:id/publication-status`, despliegue de índices únicos, auditoría de paridad restante y smoke test de Cloudinary: trasladados a la Fase 3.
- Wallet completo y compra de add-ons/planes, junto con rutas de escritura/detalle de notificaciones y contacto: planificados como migración API en la Fase 3.
- Rutas administrativas y operaciones de importación.
- Endpoints independientes de Cloudinary, mientras no se identifique un consumidor distinto de Flutter.
- Endurecimientos heredados de Fase 1:
  - limitar intentos fallidos de OTP;
  - hashear tokens de recuperación en reposo;
  - caché de catálogos/capacidades;
  - optimizar limpiezas de likes e imágenes.

La Fase 2 cierra el slice definido en este documento, pero no declara migrada toda la API usada por la app móvil. La Fase 3 continúa esa migración únicamente del lado de NestJS.
