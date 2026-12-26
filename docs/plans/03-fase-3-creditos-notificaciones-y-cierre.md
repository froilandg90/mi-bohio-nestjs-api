# Plan de Implementación — Fase 3: Créditos, Notificaciones y Cierre de Paridad

> **Estado:** propuesta de implementación API-only basada en los módulos actuales de NestJS y en los contratos/call sites existentes de Deno y Flutter.  
> **Fecha:** 2026-12-26.  
> **Objetivo:** migrar a NestJS las capacidades de API que todavía necesita la app móvil y cerrar los pendientes operativos de la Fase 2, sin modificar Flutter ni cambiar su URL base.

---

## 1. Alcance y límites

### Incluido

1. Los pendientes trasladados desde la Fase 2:
   - `GET /auth/me`.
   - `PATCH /dwellings/:id/publication-status`.
   - Despliegue/verificación controlados de los índices únicos de likes y vistas.
   - Auditoría final de paridad de las rutas de Inmuebles implementadas en Fase 2.
   - Smoke test real de Cloudinary en ambiente controlado.
2. Operaciones de créditos, cartera, compras y recargas usadas por la app.
3. Gestión de métodos de pago y lectura/seguimiento de pagos Wallet.
4. Operaciones de escritura y detalle de notificaciones usadas por la app.
5. `POST /contact-us`.
6. Pruebas de dominio, casos de uso, adaptadores y HTTP para los contratos incluidos.

### Fuera de alcance

- Cualquier modificación del repositorio, pantallas, modelos, configuración o URL base de Flutter.
- Un cutover global de `DENO_API_BASE_URL`.
- Rutas administrativas, importaciones y rutas no identificadas como necesarias para los flujos móviles.
- Endpoints independientes de Cloudinary (`POST /cloudinary/upload` y `POST /cloudinary/upload-multiple`); la app adjunta imágenes a las operaciones de creación/edición.
- Rediseño del contrato heredado o cambios incompatibles en estados, payloads, errores y códigos HTTP.

El código Flutter se consulta únicamente como referencia de los contratos que la API debe seguir ofreciendo. No se asignan tareas de implementación a ese repositorio.

---

## 2. Estado inicial de NestJS

Antes de comenzar esta fase, NestJS ya ofrece:

- Autenticación, verificación, perfil, suscripción, cuenta y catálogos del alcance previo.
- `GET /me/credit-account`.
- `GET /notifications/deliveries` y `GET /notifications/search-preferences`.
- Listados, detalle, elegibilidad, likes, reportes, creación, edición, borrado, activación y desactivación de Inmuebles.
- Health/readiness y graceful shutdown.

Por lo tanto, esta fase debe extender los módulos existentes donde corresponda; no debe duplicar endpoints ya implementados ni crear una segunda API o un mecanismo de proxy hacia Deno.

### Referencias de contrato

- Consumidores móviles: `lib/repository/api_provider.dart`, `lib/data/models/payments/`, `lib/data/models/notifications/`, `lib/pages/credit_wallet_page.dart`, `lib/pages/plans_page.dart`, `lib/pages/payment_methods_page.dart`, `lib/pages/notifications/` y `lib/pages/contact_us_page.dart`.
- Contrato de referencia: rutas y pruebas equivalentes de `mi_bohio_deno_api`.
- Base de la implementación: `AGENTS.md`, `hexagonal-architecture` y `hexagonal-testing`.

Los call sites y modelos móviles ayudan a inventariar rutas, pero **no bastan para inferir por sí solos todo el contrato**. Antes de implementar cada ruta, registrar contra Deno el método, auth, schema, códigos HTTP, envoltura de respuesta, errores, persistencia y efectos externos.

---

## 3. Capacidades y contratos por migrar

Los contratos indicados abajo describen el uso observado en el cliente móvil. Si la implementación Deno difiere en un detalle, prevalece el contrato real de Deno y se actualiza esta especificación antes de desarrollar.

### 3.1 Auth y estado de publicación — pendientes de Fase 2

#### `GET /auth/me`

- Auth: Bearer JWT válido; permite sesiones no verificadas, igual que el contrato heredado.
- Compatibilidad: probar tokens legacy sin claim `verified` con las reglas del guard existente.
- Respuesta heredada: claims permitidos `{ id, username, email }`; no devolver el token ni requerir una consulta adicional si el contrato no la necesita.
- Casos: ausente/inválido → `401`; sesión verificada, no verificada y token legacy.
- No se encontró un consumidor móvil actual; se conserva como endpoint de compatibilidad acordado en Fase 2.

#### `PATCH /dwellings/:id/publication-status`

- Mantener la ruta heredada aunque no se encontró un consumidor móvil actual.
- Aceptar el payload `{ "status": ... }` con los valores exactos permitidos por Deno.
- Auth verificada y autorización del propietario; validar ID, existencia y transición con las mismas reglas del dominio que publicación.
- No confiar en identidad/propietario enviado por body.
- Casos: ID inválido/inexistente, no propietario, estado inválido y transición válida; preservar status y shape HTTP de Deno.

### 3.2 Cartera y compras con créditos

| Operación | Contrato observado por Flutter | Reglas que debe conservar NestJS |
| --- | --- | --- |
| `GET /me/credit-movements?page=&limit=` | Página de movimientos, defaults móviles `page=1`, `limit=25` | Filtrar por usuario autenticado, orden/paginación y shape del modelo `InternalCreditMovementPage`. |
| `GET /credit/exchange-rates` | Tasas en `{ data: [...] }` | Monedas, precisión y versión vigentes; respuesta compatible con `InternalCreditExchangeRate`. |
| `POST /credit/top-ups/quote` | `{ sourceCurrency, sourceAmountMinor }` | Validar moneda/monto y cotizar usando la tasa vigente; preservar precisión, versión y shape `InternalCreditTopUpQuote`. |
| `GET /credit/purchases/quote?purpose=&resourceId=` | Propósitos usados: `FEATURED_PLAN`, `DWELLING_ADDON`, `SEARCH_PREFERENCE`; `resourceId` opcional | Devolver precio, costo en créditos y `priceVersion` compatible con `InternalCreditQuote`; validar el recurso requerido para cada propósito. |
| `POST /credit/purchases` | `{ purpose, resourceId?, requestId, priceVersion }`; el cliente espera `201` | Validar cotización/versionado, propiedad del recurso, saldo y duplicidad de `requestId`; debitar una sola vez y aplicar el beneficio correspondiente de forma consistente. |
| `GET /me/payment-methods` | Lista de métodos del usuario | Aislamiento por usuario y shape de `UserPaymentMethodModel`. |
| `POST /me/payment-methods` | `{ type, alias, reference_type, reference_value, currency }` | Validar y normalizar referencia; no devolver ni registrar datos sensibles que Deno no conserva. |
| `DELETE /me/payment-methods/:paymentMethodId` | Deshabilita/elimina el método propio y devuelve el modelo actualizado | Ownership, respuesta y política de borrado lógico/físico compatibles con Deno. |

#### Recargas Wallet y estado de pago

- `POST /credit/top-ups/wallet/qr` y `POST /credit/top-ups/wallet/direct`:
  - El request incluye `sourceCurrency`, `sourceAmountMinor`, `rateVersion` y `requestId`.
  - Puede identificar el método mediante `paymentMethodId` o incluir la referencia del pagador; conservar las reglas exactas de validación de Deno.
  - Responder con la forma que parsea `WalletPaymentRequestModel`; Flutter acepta `200` o `201`.
- `GET /credit/top-ups/pending`: devolver la recarga pendiente del usuario con el contrato heredado.
- `GET /credit/top-ups/:topUpId/status`: refrescar estado; comprobar ownership y aplicar el crédito solo al confirmarse el settlement.
- `GET /payments/pending`: preservar `204`/`404` cuando no exista pago pendiente y la respuesta heredada cuando sí exista.
- `GET /payments/wallet/:paymentId/status`: devolver el estado del pago del usuario autenticado; no aceptar IDs de otros usuarios.
- Preservar el vocabulario de estados que consume el cliente, incluidos `PENDING_USER_CONFIRMATION`, `AUTHORIZED`, `SETTLED`, `DECLINED` y `EXPIRED`, además de los alias de lectura que ya admite el modelo.

**Invariantes financieras:** cotización/versionado y cargo deben impedir cobros con precio obsoleto; `requestId` debe hacer idempotentes los reintentos; saldo, movimiento, registro de pago y aplicación del beneficio deben quedar consistentes ante fallos y solicitudes concurrentes. No marcar una recarga como acreditada antes de confirmación válida del proveedor.

### 3.3 Preferencias y entregas de notificaciones

Ya están implementados `GET /notifications/search-preferences` y `GET /notifications/deliveries`. Añadir las operaciones que Flutter usa:

| Operación | Request/resultado observado | Comportamiento requerido |
| --- | --- | --- |
| `POST /notifications/search-preferences/quote` | `{ listingLimit, periods: [...] }`; cliente acepta `200`/`201` | Validar límites/períodos y responder con la cotización heredada. |
| `POST /notifications/search-preferences` | Request serializado desde `SearchPreferenceModel` | Asociar al usuario autenticado; preservar defaults, status inicial y shape de respuesta. |
| `PATCH /notifications/search-preferences/:id` | Request serializado desde el modelo | Actualizar solo la preferencia del usuario y conservar semántica de campos omitidos. |
| `DELETE /notifications/search-preferences/:id` | Sin body | Ownership; Flutter trata `200`, `204` y `404` como éxito idempotente. |
| `PATCH /notifications/search-preferences/:id/status` | `{ status }` | Aceptar los estados del contrato móvil, comprobar ownership y preservar transición/errores de Deno. |
| `GET /notifications/deliveries/:id` | Detalle de entrega, posiblemente bajo `data` | Ownership, `404` y shape que consume la página de detalle. |
| `PATCH /notifications/deliveries/:id/read` | Sin body; `200` o `204` | Marcar como leída de forma idempotente; no permitir modificar entregas ajenas. |

- Mantener la proyección de lectura existente: orden, defaults de arrays/ventanas, `EXPIRED` derivado y eliminación de propiedades `null` como exige el contrato.
- Las preferencias pueden pagarse con créditos; integrar con los casos de uso públicos de Credits mediante un puerto/ACL, sin acceder directamente a sus colecciones.
- Validar que la cotización de notificaciones y el consumo de créditos concuerden con `POST /credit/purchases` y con el versionado de precios.

### 3.4 Contacto

#### `POST /contact-us`

- Body observado: `{ name, message }`.
- Flutter envía headers autorizados y acepta `200` o `201`; preservar la política real de auth y validación de Deno.
- Responder con el mensaje/shape que entiende `submitContactMessage`.
- Validar longitudes, normalizar entradas y evitar que el endpoint se convierta en relay de correo arbitrario.
- Si requiere correo u otro proveedor, definir un outbound port y un adaptador; no llamar SDK/HTTP externo desde el controller o el dominio.

---

## 4. Cierre operativo trasladado de Fase 2

### 4.1 Índices únicos de interacciones

Los schemas ya declaran unicidad compuesta `(dwellingId, userId)` para `dwellinglikes` y `dwellingviews`, pero Mongoose usa `autoIndex: false`.

Seguir `docs/runbooks/dwelling-interaction-indexes.md` en el ambiente autorizado:

1. Confirmar base/ambiente objetivo.
2. Buscar duplicados y tipos incompatibles; revisar manualmente cualquier hallazgo.
3. No borrar, convertir ni consolidar datos de forma automática. Si hace falta corregirlos, aprobar y documentar una migración de datos aparte.
4. Crear/verificar `uniq_dwellinglikes_dwellingId_userId` y `uniq_dwellingviews_dwellingId_userId`.
5. Guardar evidencia de `getIndexes()` y verificar likes/vistas mediante la prueba de integración/e2e pertinente.
6. No activar `autoIndex` globalmente.

### 4.2 Paridad restante de Fase 2

Comparar Deno y NestJS para detalle, vistas, likes, reportes, create, update, delete, activate/deactivate, elegibilidad y errores. La matriz por endpoint debe registrar:

- método/ruta, auth y permisos;
- body/query/multipart y validación;
- status, response body y propiedades omitidas;
- errores y códigos para ID inválido/inexistente y usuario no propietario;
- efectos Mongo/Cloudinary y concurrencia.

Los tests automáticos existentes no reemplazan esta revisión explícita de paridad. Registrar las diferencias aceptadas o corregirlas antes de dar el cierre.

### 4.3 Smoke test de Cloudinary

- Ejecutar únicamente en ambiente controlado y con credenciales suministradas por el entorno.
- Subir un archivo de prueba, confirmar el identificador público persistido y destruir el recurso; limpiar cualquier artefacto.
- Verificar comportamiento de `not found`, errores del proveedor y que no se impriman secretos.
- Documentar ambiente, resultado y limpieza sin copiar credenciales al repositorio.

---

## 5. Arquitectura y persistencia obligatorias

- Seguir `AGENTS.md`, `hexagonal-architecture` y `hexagonal-testing`.
- Ubicar capacidades bajo `src/modules/<feature>/{domain,application,infrastructure}`. El dominio será TypeScript puro; los casos de uso no importarán HTTP, ORM ni infraestructura.
- Definir puertos de salida como `Symbol` + `interface`; mapear documentos mediante adapters/mappers dedicados.
- Mantener límites entre Credits, Notifications, Users, Dwellings y contacto: comunicación por Use Cases exportados/puertos ACL o eventos, nunca consultas directas a colecciones de otro módulo.
- Una operación por Use Case; controllers HTTP delgados, validación en el borde y DTOs de respuesta explícitos.
- Mantener imports relativos `.js`, interfaces inyectadas como `import type` y clases Nest inyectadas como value imports.
- Para escrituras de saldo/pagos, diseñar atomicidad, idempotencia y carreras con la base y capacidades reales del repositorio; no asumir que varias escrituras separadas son transaccionales.
- Preservar documentos históricos de Mongo y los tipos heredados (`userId` donde sea string, IDs según la colección); no reinterpretar los modelos sin inspeccionar el schema de Deno.

---

## 6. Secuencia de ejecución

### Etapa 0 — Congelar contratos y dependencias

1. Comparar cada ruta incluida con el handler, schema, repositorio y tests de Deno.
2. Registrar ejemplos de request/response y escenarios de error para convertirlos en pruebas de contrato.
3. Identificar proveedores, variables de entorno, colecciones, índices y reglas de settlement necesarias para las capacidades financieras.
4. Confirmar qué operaciones de compra aplican planes, add-ons y preferencias, y cómo se conserva la idempotencia histórica.

### Etapa 1 — Pendientes de Fase 2

1. Implementar `GET /auth/me` y sus pruebas de JWT legacy/no verificado.
2. Implementar `PATCH /dwellings/:id/publication-status` según el contrato Deno.
3. Desplegar y comprobar índices únicos mediante el runbook y cambio controlado.
4. Completar la matriz de paridad de Inmuebles y corregir diferencias acordadas.
5. Realizar el smoke test de Cloudinary y documentar el resultado.

### Etapa 2 — Créditos y compras internas

1. Movimientos y tasas.
2. Cotizaciones de recargas y compras.
3. Compras idempotentes con verificación de saldo, versión de precio y recurso.
4. Aplicación consistente de planes/add-ons/preferencias y registro de movimientos.

### Etapa 3 — Métodos de pago y recargas Wallet

1. Listar, crear y deshabilitar métodos de pago.
2. Crear recargas QR/directas y consultar pendientes.
3. Consultar/refrescar pagos y acreditar créditos solamente después de settlement validado.
4. Cubrir reintentos, duplicados, callbacks/consultas repetidas y fallos externos conforme al diseño de Deno.

### Etapa 4 — Notificaciones y contacto

1. Cotizar, crear, editar, pausar/reactivar y borrar preferencias.
2. Consultar detalles y marcar entregas como leídas.
3. Integrar la compra de preferencias con Credits.
4. Implementar contacto con el proveedor existente detrás de un port.

### Etapa 5 — Pruebas, paridad y entrega

1. Pruebas puras de dominio y de Use Cases con puertos mockeados.
2. Pruebas de integración de adapters, mappers, persistencia, índices y proveedor.
3. E2E HTTP para auth/ownership, validación, respuestas, errores e idempotencia.
4. Ejecutar `npm run lint`, `npm test`, `npm run test:e2e` y `npm run build`.
5. Actualizar Swagger/OpenAPI, runbooks y el estado de este plan.

---

## 7. Criterios de aceptación

- Todas las rutas enumeradas en la sección 3 están implementadas en NestJS con compatibilidad documentada respecto a Deno.
- Las rutas de lectura/mutación aíslan correctamente los recursos por usuario y conservan política de auth.
- Compras y recargas resisten reintentos y concurrencia sin doble débito ni doble acreditación; pagos no confirmados no generan saldo/beneficio.
- Notificaciones conservan defaults, estados, semántica idempotente y formas que consume la app.
- El contacto valida la entrada y no expone secretos o errores internos.
- Índices desplegados y verificados en el ambiente acordado, con hallazgos de datos resueltos mediante procedimiento aprobado.
- Paridad de Fase 2 revisada y registrada; smoke test Cloudinary exitoso y artefactos limpiados.
- Lint, pruebas unitarias, e2e y build pasan.
- No se modificó Flutter ni se cambió `DENO_API_BASE_URL` como parte de esta fase.

---

## 8. Riesgos y decisiones de implementación

- **Integridad financiera:** antes de escribir, confirmar almacenamiento, proveedor y mecanismo de transacción/lock presentes en Deno y Mongo. Si no puede garantizarse atomicidad, no improvisar una solución ni activar el flujo hasta acordar el diseño.
- **Idempotencia:** acordar alcance y persistencia de `requestId`, la respuesta ante repetición con el mismo payload y el conflicto ante el mismo ID con datos distintos.
- **Precios/versiones:** definir caducidad y validación de `priceVersion`/`rateVersion` usando el contrato real del servidor de referencia.
- **IDs y ownership:** validar ObjectId/strings conforme a cada colección y comprobar propiedad en servidor para anuncios, preferencias, métodos y pagos.
- **Dependencias externas:** proveedores de correo/pago se encapsulan en adapters y se ejercitan con mocks para pruebas; smoke tests reales requieren ambiente controlado.
- **Corte de tráfico:** esta fase migra capacidades en la API, pero no cambia la configuración del cliente ni hace un cutover global.
