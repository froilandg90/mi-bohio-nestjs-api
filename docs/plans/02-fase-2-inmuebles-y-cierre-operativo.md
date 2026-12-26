# Plan de Implementación — Fase 2: Inmuebles y Cierre Operativo

> **Estado:** propuesta de alcance basada en el repositorio NestJS, el contrato de `mi_bohio_deno_api` y sus consumidores encontrados en `mi_bohio_mobile`.  
> **Fecha:** 2026-12-25.  
> **Objetivo:** completar los dos endpoints pendientes de Fase 1, cerrar la base operativa y migrar a NestJS el slice de Inmuebles de usuario sin romper los contratos heredados de Deno.

---

## 1. Decisiones de alcance

### Incluido

1. Los dos endpoints que se trasladan desde Fase 1:
   - `GET /auth/me`
   - `GET /me/credit-account`
2. Base operativa:
   - `GET /health`
   - `GET /ready`
   - Graceful shutdown.
3. Slice de Inmuebles para usuarios:
   - Detalle, vistas, likes y reportes.
   - Crear, editar y borrar anuncios.
   - Activar, desactivar y actualizar el estado de publicación.
   - Carga y destrucción de imágenes de Cloudinary dentro de crear/editar/borrar.
4. Pruebas de paridad basadas en los contratos Deno y los modelos/consumidores Flutter.

### Explícitamente diferido

- Cartera completa de créditos: movimientos, tasas, cotizaciones, compras, recargas, pagos Wallet y métodos de pago.
- Compra de add-ons de publicación y de planes con créditos.
- Operaciones de escritura/administración de notificaciones, pagos, contacto y administración.
- Paneles y rutas `/admin/dwellings...`.
- Endpoints independientes `POST /cloudinary/upload` y `POST /cloudinary/upload-multiple`: no se encontró que Flutter los consuma; Flutter adjunta los archivos a crear/editar.
- Mejoras generales heredadas de la sección 7.1 del plan de Fase 1 —bloqueo de intentos OTP, hash de tokens de recuperación, caché de catálogos y otras optimizaciones—, salvo que se acuerde incorporarlas por separado.

### Consecuencia funcional aceptada

Flutter tiene una sola URL base (`DENO_API_BASE_URL`). La decisión actual es que las operaciones de wallet y compras de crédito **no estarán disponibles en el alcance de esta fase** cuando esas rutas se sirvan desde NestJS:

- `CreditWalletPage` requiere más endpoints que el saldo y no cargará su contenido completo.
- La compra de planes y add-ons de publicación no estará disponible.
- Si crear un anuncio no tiene cobertura gratuita o de plan, Deno crea el anuncio `INACTIVE`; sin la compra de add-on no se podrá activar por ese flujo.

La liberación de Flutter debe hacer visible esta limitación y evitar presentar acciones de compra que terminen en un error genérico. Si se cambia la decisión y se necesita conservar esos flujos durante la migración, se requiere otro alcance para portarlos o mantenerlos detrás de routing compatible.

---

## 2. Estado actual y límites de la migración

- NestJS ya implementa:
  - `GET /dwellings/list`
  - `GET /dwellings/my-dwellings`
  - `GET /dwellings/publication-eligibility`
- NestJS ya tiene lectura y lógica interna de saldo de créditos, pero no expone `GET /me/credit-account`.
- NestJS ya tiene casos de uso para consultar y eliminar la cuenta de créditos, utilizados por el borrado de cuenta.
- `DwellingListing` en NestJS es una proyección de lectura. No es todavía un agregado de escritura.
- La configuración de Dwellings de NestJS y Deno usa esquemas permisivos (`strict: false`) para conservar campos históricos.
- `/auth/me` está en Deno y acepta sesiones no verificadas. No se encontró un consumidor directo de esta ruta en el código Flutter actual; se porta por paridad con el contrato existente.
- El plan de Fase 1 contabiliza 27 endpoints. Los dos trasladados dejan de ser pendientes de Fase 1 y pasan a este alcance; `/health` y `/ready` no forman parte de ese conteo.

**No hacer un cambio global de URL base sin auditar todas las rutas que Flutter todavía envía a Deno.** Además de créditos, hay operaciones de notificaciones, pagos, métodos de pago y contacto que no pertenecen a este alcance. Una migración por fases debe conservar esas rutas o deshabilitarlas deliberadamente.

---

## 3. Contratos HTTP incluidos

### 3.1 Endpoints trasladados de Fase 1

#### `GET /auth/me`

- **Acceso:** Bearer JWT válido; permite usuario no verificado.
- **Compatibilidad:** tokens heredados sin claim `verified` se tratan como verificados por el guard existente.
- **Respuesta `200`:** claims `{ id, username, email }`, sin requerir consulta adicional de usuario.
- **Errores principales:** `401` si falta o no es válido el token.

#### `GET /me/credit-account`

- **Acceso:** Bearer JWT verificado.
- **Lógica:** consultar por `userId` tipo `String`; si no hay cuenta, saldo `0`.
- **Respuesta `200`:**

  ```json
  { "balanceCredits": 0 }
  ```

- **Nota:** este endpoint solo da el saldo. No implementa movimientos, compras, recargas ni pagos.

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
- `PATCH /dwellings/{id}/publication-status`: aceptar `{ "status": ... }` y conservar la ruta Deno aunque no se encontró un consumidor Flutter actual.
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
- **Decisión pendiente antes de implementar el borrado:** Deno elimina el anuncio y sus imágenes, pero no limpia explícitamente `dwellinglikes`, `dwellingviews` ni `dwelling_reports` asociados al anuncio. Recomendación: borrar likes y vistas huérfanos y conservar reportes como auditoría, sin cambiar el contrato HTTP. Acordar la política antes del caso de uso y sus pruebas.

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

## 6. Secuencia de implementación

### Etapa 0 — Contrato de paridad

1. Mantener como fuentes de verdad:
   - Deno: `src/routes/auth.ts`, `src/routes/internal-credit.ts`, `src/routes/dwellings.ts`, `src/routes/dwelling-write.ts`, `src/routes/cloudinary.ts`, `src/route-guards.ts`.
   - Flutter: `lib/repository/api_provider.dart`, `lib/data/models/dwelling_model.dart`, páginas/blocs de detalle, likes, reportes, mis anuncios y formulario de anuncio.
2. Congelar por operación request, response, status, auth, errores, persistencia, efectos externos y caller Flutter.
3. Confirmar la decisión de borrado de interacciones huérfanas de la sección 4.5.

### Etapa 1 — Operaciones compartidas y endpoints trasladados

1. Implementar `/health`, `/ready`, Observe ignore y graceful shutdown.
2. Implementar `GET /auth/me`; probar token verificado, no verificado, heredado sin claim y ausente/inválido.
3. Implementar `GET /me/credit-account`; probar saldo existente, cuenta inexistente `0`, 401 y 403.
4. Actualizar Swagger/OpenAPI con contratos y respuestas de error.

### Etapa 2 — Modelo y adaptadores de Inmuebles

1. Definir el agregado de escritura y sus invariantes sin romper la proyección de lectura ya existente.
2. Implementar mappers y repositorios para anuncios, likes, vistas y reportes.
3. Definir y desplegar índices requeridos de forma controlada.
4. Implementar puertos/adaptadores para catálogo, cuenta/suscripción y Cloudinary.

### Etapa 3 — Detalle e interacciones

1. `GET /dwellings/{id}` y persistencia de vistas únicas.
2. GET/POST de likes, conservando el toggle y la respuesta heredada.
3. POST de reportes y validación del enum/description.

### Etapa 4 — Escritura, imágenes y publicación

1. POST create con JSON/multipart, validación, cobertura y carga Cloudinary.
2. PATCH edit parcial, incluyendo borrado de precio, reemplazo de imágenes y compensación de fallos.
3. PATCH activate/deactivate/publication-status con ownership y recálculo de reglas.
4. DELETE con Cloudinary, persistencia y política aprobada para likes/vistas/reportes.
5. Reflejar en Flutter que compras de créditos/add-ons están diferidas y no ofrecer una acción que falle con 404. El anuncio sin cobertura puede quedar `INACTIVE`.

### Etapa 5 — Verificación y liberación

1. Completar pruebas unitarias, integración y e2e de todos los casos de aceptación.
2. Ejecutar lint, unit tests, e2e, build y auditoría de límites hexagonales.
3. Hacer smoke test de configuración real de Cloudinary solo en ambiente controlado; no imprimir credenciales.
4. Auditar toda ruta que el cliente aún envía a Deno antes de cambiar `DENO_API_BASE_URL`. No hacer cutover global mientras rutas fuera de Fase 2 no estén preservadas o explícitamente deshabilitadas.

---

## 7. Matriz mínima de pruebas

### Auth y crédito trasladados

- `/auth/me`: JWT ausente/inválido, JWT no verificado, token heredado sin claim `verified`, forma exacta de respuesta.
- `/me/credit-account`: saldo existente, inexistente → `0`, usuario no verificado y anónimo.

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
- Eliminar solo propietario, limpieza de imágenes y política acordada de registros relacionados.

### Pruebas de referencia existentes

- Deno: `tests/dwelling_detail_integration_test.ts`, `tests/my_dwellings_integration_test.ts`, `tests/contracts_test.ts`.
- Flutter: `test/details_like_auth_test.dart`, `test/api_provider_dwelling_publication_test.dart`, `test/my_dwellings_bloc_test.dart`, `test/add_dwelling_bloc_test.dart`, `test/dwelling_report_action_test.dart`.
- NestJS: sumar cobertura equivalente en Supertest y conservar tests de dominio/use cases/adaptadores según `hexagonal-testing`.

---

## 8. Fuera de alcance y riesgos a revisar después

- Wallet completo y compra de add-ons/planes: afecta `CreditWalletPage`, `plans_page.dart` y el flujo de cobertura de `MyDwellingsPage`.
- Rutas de mutación de notificaciones y pagos: Flutter aún las consume, pero no son parte del slice definido aquí; requieren seguir disponibles o tener una fase propia antes de un corte global.
- Rutas administrativas y operaciones de importación.
- Endpoints independientes de Cloudinary, mientras no se identifique un consumidor distinto de Flutter.
- Endurecimientos heredados de Fase 1:
  - limitar intentos fallidos de OTP;
  - hashear tokens de recuperación en reposo;
  - caché de catálogos/capacidades;
  - optimizar limpiezas de likes e imágenes.

La salida de Fase 2 no debe declararse como migración completa de toda la API mientras existan rutas móviles fuera de Nest que no estén preservadas, enrutadas o deshabilitadas explícitamente.
