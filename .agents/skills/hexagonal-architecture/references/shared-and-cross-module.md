# Shared Kernel (`src/shared/`) & Cross-Module Communication

## 1. Shared Kernel Discipline (`src/shared/`)

`src/shared/` is **not** a catch-all `CommonModule` or `utils/` dumping ground. An artifact belongs in `src/shared/` ONLY if it is domain-agnostic infrastructure or a foundational domain building block shared by all modules:

- `src/shared/domain/`: Base `DomainError`, generic Value Objects if truly universal (e.g., `Uuid`, `DateRange`), domain event base interface. **100% pure TypeScript.**
- `src/shared/application/`: Strictly global outbound port contracts (e.g., `CLOCK_PORT` / `ClockPort`, `EVENT_PUBLISHER_PORT` / `EventPublisherPort`).
- `src/shared/infrastructure/`: Global NestJS modules and cross-cutting adapters (`DatabaseModule`, `ConfigModule`, global `DomainExceptionFilter`, global `EventEmitterAdapter`).

### `src/shared/domain/errors/domain.error.ts`

```typescript
export type DomainErrorKind =
  | 'VALIDATION'
  | 'INVARIANT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN';

export interface DomainErrorParams {
  code: string;
  kind: DomainErrorKind;
  message: string;
  metadata?: Record<string, unknown>;
}

export class DomainError extends Error {
  public readonly code: string;
  public readonly kind: DomainErrorKind;
  public readonly metadata?: Record<string, unknown>;

  constructor(params: DomainErrorParams) {
    super(params.message);
    this.name = new.target.name;
    this.code = params.code;
    this.kind = params.kind;
    this.metadata = params.metadata;
  }
}
```

### `src/shared/infrastructure/http/filters/domain-exception.filter.ts`

Register this filter in `AppModule` via `{ provide: APP_FILTER, useClass: DomainExceptionFilter }` so both `main.ts` and `@nestjs/testing` e2e modules apply it automatically without duplicating setup.

Important: Catch `DomainError` specifically (`@Catch(DomainError)`) so Nest's own `HttpException`s (validation 400s, authentication 401s, authorization 403s, rate-limit 429s) continue through Nest's built-in exception handling untouched!

```typescript
import {
  Catch,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  DomainError,
  type DomainErrorKind,
} from '../../../domain/errors/domain.error.js';

const STATUS_BY_KIND: Record<DomainErrorKind, HttpStatus> = {
  VALIDATION: HttpStatus.BAD_REQUEST,
  INVARIANT: HttpStatus.UNPROCESSABLE_ENTITY,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  UNAUTHORIZED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN: HttpStatus.FORBIDDEN,
};

@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter<DomainError> {
  catch(exception: DomainError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const statusCode = STATUS_BY_KIND[exception.kind] ?? HttpStatus.BAD_REQUEST;

    response.status(statusCode).json({
      statusCode,
      code: exception.code,
      message: exception.message,
      ...(exception.metadata ? { details: exception.metadata } : {}),
    });
  }
}
```

---

## 2. Cross-Module Communication Rules

Every module under `src/modules/<feature>/` owns its persistence schema and domain invariants.

### Strictly Forbidden Cross-Module Coupling
- **NEVER** import another module's `infrastructure/` files (ORM entities, Drizzle tables, persistence adapters, controllers, or DTOs). *(This overrides `nestjs-feature` item 12, which suggests querying another feature's table directly.)*
- **NEVER** import or inject another module's outbound port tokens (`PROPERTY_REPOSITORY_PORT`).
- **NEVER** leak Module B's Domain Entities directly inside Module A's `domain/` layer.
- **NEVER** create circular module imports (`forwardRef()` indicates a broken module boundary; extract the shared concept or decouple through an outbound port / domain event).

### Pattern A: Synchronous Call via Outbound Port + Anti-Corruption Adapter (Recommended)

Suppose `bookings` needs to verify that a property in `properties` exists and is `PUBLISHED` before creating a booking:

1. **`properties` exports a public Use Case** in `PropertiesModule`:
   ```typescript
   @Module({
     // ...
     exports: [GetPropertyByIdUseCase],
   })
   export class PropertiesModule {}
   ```
2. **`bookings` defines its own Outbound Port** in `src/modules/bookings/application/ports/out/property-lookup.port.ts` with only the data `bookings` cares about:
   ```typescript
   export const PROPERTY_LOOKUP_PORT = Symbol('PROPERTY_LOOKUP_PORT');

   export interface BookablePropertySnapshot {
     id: string;
     hostId: string;
     isPublished: boolean;
     nightlyAmountCents: number;
     currency: 'USD' | 'CUP' | 'EUR';
   }

   export interface PropertyLookupPort {
     findBookableProperty(propertyId: string): Promise<BookablePropertySnapshot | null>;
   }
   ```
3. **`bookings` implements an Outbound Adapter** in `src/modules/bookings/infrastructure/adapters/out/properties/in-process-property-lookup.adapter.ts` that calls `GetPropertyByIdUseCase` and translates the result into `BookablePropertySnapshot`:
   ```typescript
   import { Injectable } from '@nestjs/common';
   import { GetPropertyByIdUseCase } from '../../../../properties/application/use-cases/get-property-by-id.use-case.js';
   import { PropertyNotFoundError } from '../../../../properties/domain/errors/property.errors.js';
   import type {
     BookablePropertySnapshot,
     PropertyLookupPort,
   } from '../../../application/ports/out/property-lookup.port.js';

   @Injectable()
   export class InProcessPropertyLookupAdapter implements PropertyLookupPort {
     constructor(private readonly getPropertyById: GetPropertyByIdUseCase) {}

     async findBookableProperty(propertyId: string): Promise<BookablePropertySnapshot | null> {
       try {
         const property = await this.getPropertyById.execute(propertyId);
         return {
           id: property.id,
           hostId: property.hostId,
           isPublished: property.status === 'PUBLISHED',
           nightlyAmountCents: property.nightlyPrice.amountCents,
           currency: property.nightlyPrice.currency,
         };
       } catch (error) {
         if (error instanceof PropertyNotFoundError) {
           return null;
         }
         throw error;
       }
     }
   }
   ```
4. **`BookingsModule` imports `PropertiesModule`** and binds `{ provide: PROPERTY_LOOKUP_PORT, useClass: InProcessPropertyLookupAdapter }`.

Why this matters: `Bookings`'s `domain/` and `application/` remain 100% independent of `Properties`, are trivially unit-testable with a 3-line stub, and could even move to an HTTP microservice later by swapping `InProcessPropertyLookupAdapter` without touching a single line in `bookings/domain` or `bookings/application`.

### Pattern B: Asynchronous Side Effects via Domain / Integration Events

When an action in Module A triggers eventual side effects in Module B ("when a booking is confirmed, notify the host"):

1. Module A defines or uses an outbound `EventPublisherPort` (`src/shared/application/ports/out/event-publisher.port.ts`) implemented in `src/shared/infrastructure/` with `@nestjs/event-emitter` (or `@nestjs/outbox` / `@nestjs/bullmq` when delivery must survive crashes).
2. Module A's Use Case publishes a plain event payload after persisting state.
3. Module B handles the event through an **Inbound Event Adapter** in `src/modules/<module-b>/infrastructure/adapters/in/events/<event-name>.listener.ts` (`@OnEvent('booking.confirmed')`), which delegates immediately to one of Module B's Application Use Cases.
