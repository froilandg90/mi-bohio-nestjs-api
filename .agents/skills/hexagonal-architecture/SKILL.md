---
name: hexagonal-architecture
description: Mandatory Modular Hexagonal Architecture (Ports and Adapters) rules, directory layout (src/modules/<feature>/{domain,application,infrastructure}), inward dependency rules, Symbol DI tokens, DomainError-to-HTTP mapping, and cross-module boundaries for this NestJS 12 application. MUST be loaded whenever creating, extending, refactoring, or reviewing any NestJS module, endpoint, controller, use case, domain entity, repository, persistence adapter, or external integration. Overrides flat module layouts in nestjs-feature and nestjs-data.
license: MIT
compatibility: Written for NestJS 12 (@nestjs/core 12.x, ESM, Vitest) on Node.js 20+.
---

# Modular Hexagonal Architecture (Ports & Adapters)

Every business feature added to this repository MUST be implemented as an isolated NestJS module inside `src/modules/<feature>/` structured around **Hexagonal Architecture (Ports and Adapters)**.

> **Precedence over generic NestJS skills:** Whenever `nestjs-feature`, `nestjs-data`, or `nestjs-testing` show flat `controller -> service -> repository` layouts, throwing `HttpException` inside business logic, or querying another feature's database table directly, **the rules in this skill take strict precedence**. Use the official `nestjs-*` skills for NestJS 12 package APIs, security primitives, ORM query mechanics, and production ops, while placing every artifact in the hexagonal layer defined here.

## 1. Directory Layout

```text
src/
├── main.ts
├── app.module.ts                            # Root composition module
├── shared/                                  # Minimal cross-cutting kernel (NO business features)
│   ├── domain/                              # Base DomainError, shared Value Objects (100% pure TS)
│   ├── application/                         # Strictly global port contracts if needed (e.g., ClockPort)
│   └── infrastructure/                      # Global infra modules (DB connection, config, DomainExceptionFilter)
└── modules/
    └── <feature>/                           # One folder per business capability (kebab-case plural, e.g., properties)
        ├── domain/                          # CORE HEXAGON: 100% pure TypeScript
        │   ├── entities/                    # Aggregate roots & domain entities (<entity>.entity.ts)
        │   ├── value-objects/               # Immutable self-validating value objects (<name>.vo.ts)
        │   ├── errors/                      # Domain errors extending DomainError (<name>.errors.ts)
        │   ├── events/                      # Pure domain event payloads (only when needed)
        │   └── services/                    # Pure multi-entity domain services (only when needed)
        ├── application/                     # APPLICATION RING: Use cases & ports
        │   ├── ports/
        │   │   ├── in/                      # Optional inbound port interfaces (when multiple driving adapters share a contract)
        │   │   └── out/                     # Outbound port interfaces + Symbol DI tokens (<name>.port.ts)
        │   └── use-cases/                   # Single-purpose use cases (<verb>-<noun>.use-case.ts)
        ├── infrastructure/                  # OUTER RING: Driving & driven adapters
        │   └── adapters/
        │       ├── in/                      # Driving (primary) adapters
        │       │   └── http/                # Controllers, request schemas/DTOs, response DTOs, HTTP mappers
        │       │       ├── <feature>.controller.ts
        │       │       └── dto/
        │       │   # Other triggers sit beside http/: events/, jobs/, graphql/, ws/, cli/
        │       └── out/                     # Driven (secondary) adapters implementing ports/out
        │           └── persistence/         # ORM entities/tables, repository adapters, persistence mappers
        │               ├── <entity>-repository.adapter.ts
        │               ├── entities/
        │               └── mappers/
        │           # Other integrations sit beside persistence/: external-api/, cache/, storage/, mail/
        └── <feature>.module.ts              # Module composition root (wires UseCases, Controllers, Port Tokens -> Adapters)
```

Create only the subfolders a module actually uses; never commit empty placeholder directories or barrel `index.ts` files.

## 2. The Dependency Rule & Pragmatic DI

Dependencies point **strictly inward**:

```text
infrastructure  ───►  application  ───►  domain
```

| Layer | Responsibility | Allowed Imports | Strictly Forbidden |
| --- | --- | --- | --- |
| **`domain/`** | Business invariants, state transitions, entities, value objects, domain errors | Same module's `domain/`, `src/shared/domain/`, Node built-ins (`node:crypto`) | **Zero `@nestjs/*` imports** (no `@Injectable()`, no `HttpException`), zero ORMs (`typeorm`, `drizzle-orm`, `prisma`), zero Zod/Swagger/HTTP, zero imports from `application/` or `infrastructure/` |
| **`application/`** | Use-case orchestration (`execute()`), outbound port interfaces & `Symbol` tokens, plain input/output contracts | Same module's `domain/` & `application/`, `src/shared/{domain,application}`, **ONLY `Injectable` and `Inject` from `@nestjs/common`** | `HttpException` (`NotFoundException`, `ConflictException`, etc.), HTTP `Request`/`Response`, Guards/Pipes/Interceptors, ORM clients/entities/tables/SQL, HTTP DTOs, anything from `infrastructure/` |
| **`infrastructure/`** | HTTP controllers & validation schemas, event/job handlers, ORM schemas & repository adapters, external SDK clients, persistence & response mappers | Same module's `application/` & `domain/`, `src/shared/*`, `@nestjs/*`, ORMs, Zod, external SDKs | Business rules or invariant checks inside controllers or adapters; leaking ORM entities/rows into `application/` or HTTP responses |
| **`<feature>.module.ts`** | Binds `{ provide: PORT_TOKEN, useClass: ConcreteAdapter }`, registers controllers and use cases, declares public `exports` | All layers of its own module, exported modules from `src/shared/infrastructure` or other feature modules | Exporting repository adapters, outbound port tokens, or ORM models |

## 3. NestJS 12 ESM + TypeScript `isolatedModules` Rules

This project uses ESM (`"type": "module"`, `"module": "nodenext"`) with `"isolatedModules": true` and `"emitDecoratorMetadata": true`. Follow these three import rules strictly or compilation/startup will fail:

1. **Always include `.js` on relative imports**:
   ```typescript
   import { Property } from '../../domain/entities/property.entity.js';
   ```
2. **Injecting an Outbound Port (interface + `Symbol` token) in `@Injectable()` classes**:
   - Import the `Symbol` token as a **value import**.
   - Import the TypeScript `interface` with **`import type`** (required under `isolatedModules` + `emitDecoratorMetadata` to prevent `TS1272`):
   ```typescript
   import { Inject, Injectable } from '@nestjs/common';
   import { PROPERTY_REPOSITORY_PORT } from '../ports/out/property-repository.port.js';
   import type { PropertyRepositoryPort } from '../ports/out/property-repository.port.js';

   @Injectable()
   export class CreatePropertyUseCase {
     constructor(
       @Inject(PROPERTY_REPOSITORY_PORT)
       private readonly propertyRepository: PropertyRepositoryPort,
     ) {}
   }
   ```
3. **Injecting a concrete class by constructor type (e.g., a Use Case into a Controller)**:
   - Use a **value import**, NEVER `import type` (a type-only import erases runtime decorator metadata and crashes Nest DI with `Nest can't resolve dependencies (?)`):
   ```typescript
   import { CreatePropertyUseCase } from '../../../application/use-cases/create-property.use-case.js';
   ```

## 4. Core Rules per Layer

### Domain (`domain/`)
- **Rich entities over anemic bags**: Enforce invariants in factory methods (`Entity.create(...)`) and behavior methods (`property.publish()`, `booking.cancel()`). Provide a separate `Entity.reconstitute(props)` static method so persistence mappers can rehydrate existing database records without re-running creation side effects.
- **Value Objects**: Encapsulate domain primitives with rules (email, money, date ranges, coordinates) in immutable Value Objects (`equals()`, factory validation).
- **Domain Errors**: Throw expressive subclasses of `DomainError` (`src/shared/domain/errors/domain.error.ts`), e.g. `PropertyNotFoundError`, `InvalidPriceError`, `PropertyAlreadyPublishedError`.

### Application (`application/`)
- **Simple, single-purpose Use Cases**: One class per business operation (`CreatePropertyUseCase`, `ArchivePropertyUseCase`, `GetPropertyByIdUseCase`) exposing a single public `execute(input): Promise<output>` method. Do not add CQRS command/query buses unless a task explicitly asks for them.
- **Plain inputs and outputs**: Define `CreatePropertyInput` / `PropertyOutput` (or return Domain Entities mapped at the inbound adapter boundary, or plain read projections for list queries) using plain TypeScript types/interfaces inside `application/` — never import Zod HTTP schemas or Swagger DTOs into `application/`.
- **Outbound Ports (`application/ports/out/`)**: Every external side effect or data source (persistence, payment gateway, email sender, file storage, cross-module lookup, event publisher) is accessed through a `Symbol` token + TypeScript `interface` defined by the consuming application layer.

### Infrastructure (`infrastructure/`)
- **Driving HTTP Adapters (`adapters/in/http/`)**:
  - Controllers do HTTP only: validate request params/query/body via Zod (`StandardSchemaValidationPipe` with `@Body({ schema })`) or DTOs, extract the authenticated user, call **one** Use Case, set the HTTP status code (`@HttpCode(...)` when not default), and map the result to an explicit HTTP Response shape.
  - Never return raw ORM rows or unmapped internal structures.
- **Error Translation**:
  - Let `DomainError` subclasses bubble out of Use Cases into the global `DomainExceptionFilter` (registered via `APP_FILTER` in `AppModule`; see [references/shared-and-cross-module.md](references/shared-and-cross-module.md)), which maps semantic error kinds (`NOT_FOUND` -> 404, `CONFLICT` -> 409, `VALIDATION` / `INVARIANT` -> 400/422, `FORBIDDEN` -> 403, `UNAUTHORIZED` -> 401) consistently across all routes.
- **Driven Persistence Adapters (`adapters/out/persistence/`)**:
  - Keep ORM entities (`*.orm-entity.ts`) or Drizzle table schemas (`*.schema.ts`) completely separate from `domain/entities/*.entity.ts`.
  - Use a dedicated `PersistenceMapper` (`toDomain()` and `toPersistence()`).
  - Translate database constraint errors (such as PostgreSQL `23505` / SQLite `SQLITE_CONSTRAINT_UNIQUE`) into semantic `DomainError` subclasses inside the adapter; never leak raw ORM/driver exceptions as business errors.

## 5. Naming Conventions

| Artifact | Path inside `src/modules/<feature>/` | File Name | Exported Name |
| --- | --- | --- | --- |
| Module | `./` | `<feature>.module.ts` | `<Feature>Module` |
| Domain Entity | `domain/entities/` | `<entity>.entity.ts` | `<Entity>` |
| Value Object | `domain/value-objects/` | `<name>.vo.ts` | `<Name>` |
| Domain Errors | `domain/errors/` | `<feature>.errors.ts` | `<SpecificReason>Error` |
| Use Case | `application/use-cases/` | `<verb>-<noun>.use-case.ts` | `<Verb><Noun>UseCase` |
| Outbound Port | `application/ports/out/` | `<name>.port.ts` | `<NAME>_PORT` (`Symbol`), `<Name>Port` (`interface`) |
| HTTP Controller | `infrastructure/adapters/in/http/` | `<feature>.controller.ts` | `<Feature>Controller` |
| HTTP DTO / Schema | `infrastructure/adapters/in/http/dto/` | `<verb>-<noun>.schema.ts` / `.dto.ts` | `create<Entity>Schema`, `<Entity>ResponseDto` |
| Persistence Adapter | `infrastructure/adapters/out/persistence/` | `<entity>-repository.adapter.ts` | `<Orm><Entity>RepositoryAdapter` |
| ORM Entity / Table | `infrastructure/adapters/out/persistence/entities/` | `<entity>.orm-entity.ts` / `.schema.ts` | `<Entity>OrmEntity` / `<entities>Table` |
| Persistence Mapper | `infrastructure/adapters/out/persistence/mappers/` | `<entity>-persistence.mapper.ts` | `<Entity>PersistenceMapper` |

## 6. Step-by-Step Workflow When Adding or Changing a Module

1. **Shared Foundation (first feature only)**: Ensure `src/shared/domain/errors/domain.error.ts` and `src/shared/infrastructure/http/filters/domain-exception.filter.ts` exist and `DomainExceptionFilter` is registered via `APP_FILTER` in `AppModule` ([references/shared-and-cross-module.md](references/shared-and-cross-module.md)).
2. **Model the Domain (`domain/`)**: Write Value Objects, Entities (`create` + `reconstitute`), and `DomainError` subclasses. Add pure unit tests (`*.spec.ts`).
3. **Define Ports & Use Cases (`application/`)**: Declare outbound port `Symbol`s and interfaces in `ports/out/`. Implement focused Use Cases in `use-cases/`. Add unit tests with mocked ports (`hexagonal-testing` skill).
4. **Implement Driven Adapters (`infrastructure/adapters/out/`)**: Create persistence schema/ORM entity, `PersistenceMapper`, and concrete repository adapter implementing the outbound port.
5. **Implement Driving Adapters (`infrastructure/adapters/in/`)**: Create request schemas/DTOs, response DTOs/mappers, and thin HTTP controller invoking Use Cases.
6. **Wire the Module (`<feature>.module.ts` & `app.module.ts`)**: Bind `{ provide: PORT_TOKEN, useClass: Adapter }`, register controllers and use cases, export only public Use Cases if needed by other modules, and import `<Feature>Module` in `AppModule`.
7. **Verify**: Run `npm run lint`, `npm test`, `npm run test:e2e`, and `npm run build`, and confirm zero inward-dependency violations.

## References

- Complete end-to-end code blueprint of a Hexagonal NestJS 12 ESM module: [references/module-blueprint.md](references/module-blueprint.md)
- `src/shared/` (`DomainError`, `DomainExceptionFilter`) and cross-module communication patterns (Outbound Port + ACL Adapter, Domain Events): [references/shared-and-cross-module.md](references/shared-and-cross-module.md)
