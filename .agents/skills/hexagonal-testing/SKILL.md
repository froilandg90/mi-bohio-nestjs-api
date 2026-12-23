---
name: hexagonal-testing
description: Testing strategy and Vitest recipes for Modular Hexagonal Architecture in NestJS 12 (ESM) - pure TypeScript unit tests for domain entities and value objects (zero NestJS), unit tests for application use cases with mocked outbound port tokens (vi.fn()), integration tests for outbound persistence adapters and mappers, and Supertest HTTP e2e tests verifying DomainExceptionFilter mappings. Load whenever writing, updating, or fixing tests in this project.
license: MIT
compatibility: Written for NestJS 12 (@nestjs/core 12.x, ESM, Vitest) on Node.js 20+.
---

# Testing a Modular Hexagonal NestJS Application

Hexagonal boundaries make tests fast and deterministic because business rules and use-case orchestration do not depend on HTTP, databases, or the NestJS runtime. Combine this skill with `nestjs-testing` (for auth overrides, global guard overrides, and database isolation details).

## 1. The 4-Level Hexagonal Testing Strategy

| Layer | File Location | Needs `@nestjs/testing`? | What to Test |
| --- | --- | --- | --- |
| **1. Domain (`domain/`)** | Co-located: `src/modules/<feature>/domain/**/*.spec.ts` | **No** (pure TypeScript) | Value object validation & equality, entity factory invariants (`create`), state transitions (`publish`, `cancel`), thrown `DomainError` codes/kinds |
| **2. Application (`application/`)** | Co-located: `src/modules/<feature>/application/use-cases/*.use-case.spec.ts` | **No** for logic (`new UseCase(mockPort)`); optional 1 test for `<Feature>Module` DI token wiring | Use-case orchestration, interaction with mocked outbound ports (`vi.fn()`), domain error propagation when records are missing or rules fail |
| **3. Outbound Adapters (`infrastructure/adapters/out/`)** | Co-located: `src/modules/<feature>/infrastructure/adapters/out/**/*.spec.ts` | Only if testing Nest DB module integration | `PersistenceMapper` round-trips (`toPersistence` -> `toDomain`), real SQL queries against an isolated per-file test database, unique constraint violations translated into `DomainError` |
| **4. Inbound HTTP / E2E (`infrastructure/adapters/in/http/`)** | `test/<feature>.e2e-spec.ts` | **Yes** (`AppModule` + Supertest) | Route paths, HTTP status codes, request validation (400), auth/permissions (401/403), `DomainExceptionFilter` error responses (404/409/422), response DTO shape (confirming zero leaked DB columns) |

**Default coverage rule:** When a task does not prescribe exact test files, cover every modified or added feature with:
1. Focused pure unit tests for non-trivial `domain/` invariants and `application/` use cases.
2. Focused integration/e2e tests covering the primary happy path and main error paths (`400`, `404`/`409`) of new or changed HTTP endpoints.

---

## 2. Vitest + ESM Conventions

- Unit & adapter tests (`src/**/*.spec.ts`): `npm test` (or `npx vitest run src/modules/<feature>/...`).
- End-to-end tests (`test/**/*.e2e-spec.ts`): `npm run test:e2e`.
- Relative imports in every `.spec.ts` and `.e2e-spec.ts` file MUST end in `.js`.
- Always use `vi.fn()`, `vi.spyOn()`, and `vi.resetAllMocks()` — never `jest.*`.
- Isolate stateful resources per test file (e.g., temporary database file/schema per test file) because Vitest runs test files in parallel.

---

## 3. Recipes by Layer

### Level 1: Pure Domain Unit Test (`domain/**/*.spec.ts`)

Never spin up `Test.createTestingModule()` to test `domain/`. Instantiate entities and value objects directly:

```typescript
import { describe, expect, it } from 'vitest';
import { DomainError } from '../../../../shared/domain/errors/domain.error.js';
import { Property } from './property.entity.js';
import {
  InvalidNightlyPriceError,
  NightlyPrice,
} from '../value-objects/nightly-price.vo.js';

describe('Property (Domain Entity)', () => {
  it('rejects non-positive nightly prices', () => {
    expect(() => NightlyPrice.create(0, 'USD')).toThrow(InvalidNightlyPriceError);
  });

  it('creates a DRAFT property and prevents publishing after archiving', () => {
    const property = Property.create({
      hostId: 'host-1',
      slug: 'Playa-Bohio',
      title: '  Casa Playa Bohío  ',
      nightlyPrice: NightlyPrice.create(12_500, 'USD'),
    });

    expect(property.status).toBe('DRAFT');
    expect(property.slug).toBe('playa-bohio');
    expect(property.title).toBe('Casa Playa Bohío');
  });

  it('exposes semantic code and kind on DomainError', () => {
    expect(() =>
      Property.create({
        hostId: 'host-1',
        slug: 'ab',
        title: 'Hi',
        nightlyPrice: NightlyPrice.create(5000, 'USD'),
      }),
    ).toThrowError(
      expect.objectContaining({
        code: 'PROPERTY_TITLE_TOO_SHORT',
        kind: 'VALIDATION',
      } satisfies Partial<DomainError>),
    );
  });
});
```

### Level 2: Application Use Case Unit Test (`application/use-cases/*.use-case.spec.ts`)

Instantiate the Use Case directly with a typed mock implementing the `OutboundPort` interface (`Mocked<Port>`). Assert `DomainError` subclasses — NEVER `NotFoundException` or HTTP status codes!

```typescript
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import type { PropertyRepositoryPort } from '../ports/out/property-repository.port.js';
import { PropertyNotFoundError } from '../../domain/errors/property.errors.js';
import { GetPropertyByIdUseCase } from './get-property-by-id.use-case.js';

describe('GetPropertyByIdUseCase', () => {
  let repositoryMock: Mocked<PropertyRepositoryPort>;
  let useCase: GetPropertyByIdUseCase;

  beforeEach(() => {
    repositoryMock = {
      save: vi.fn(),
      findById: vi.fn(),
      findBySlug: vi.fn(),
    };
    useCase = new GetPropertyByIdUseCase(repositoryMock);
  });

  it('throws PropertyNotFoundError when repository returns null', async () => {
    repositoryMock.findById.mockResolvedValue(null);

    await expect(useCase.execute('missing-id')).rejects.toThrow(
      PropertyNotFoundError,
    );
    expect(repositoryMock.findById).toHaveBeenCalledWith('missing-id');
  });
});
```

#### Module DI Wiring Test (Optional Smoke Test)

To verify that `<Feature>Module` binds every `Symbol` port token and value import properly (catching `import type` mistakes on injected classes before e2e):

```typescript
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { CreatePropertyUseCase } from './application/use-cases/create-property.use-case.js';
import { PropertiesModule } from './properties.module.js';

describe('PropertiesModule wiring', () => {
  it('resolves all controllers and use cases from the module container', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PropertiesModule],
    }).compile();

    expect(moduleRef.get(CreatePropertyUseCase)).toBeInstanceOf(
      CreatePropertyUseCase,
    );
  });
});
```

### Level 3: Outbound Persistence Adapter & Mapper Test (`infrastructure/adapters/out/persistence/*.spec.ts`)

Always verify two things on persistence adapters:
1. `PersistenceMapper` round-trips preserve all domain properties via `reconstitute()`.
2. Database constraint violations (e.g., duplicate unique key) translate into the expected `DomainError` (`kind: 'CONFLICT'`), rather than leaking raw SQL/driver errors.

```typescript
import { describe, expect, it } from 'vitest';
import { Property } from '../../../../domain/entities/property.entity.js';
import { DuplicatePropertySlugError } from '../../../../domain/errors/property.errors.js';
import { NightlyPrice } from '../../../../domain/value-objects/nightly-price.vo.js';
import { DrizzlePropertyRepositoryAdapter } from './property-repository.adapter.js';

describe('DrizzlePropertyRepositoryAdapter', () => {
  it('persists, rehydrates, and maps duplicate slug violations to DuplicatePropertySlugError', async () => {
    const adapter = new DrizzlePropertyRepositoryAdapter();
    const first = Property.create({
      hostId: 'host-1',
      slug: 'villa-habana',
      title: 'Villa Habana',
      nightlyPrice: NightlyPrice.create(10_000, 'USD'),
    });
    const duplicate = Property.create({
      hostId: 'host-2',
      slug: 'villa-habana',
      title: 'Otra Villa Habana',
      nightlyPrice: NightlyPrice.create(15_000, 'USD'),
    });

    await adapter.save(first);
    const loaded = await adapter.findById(first.id);
    expect(loaded?.slug).toBe('villa-habana');
    expect(loaded?.nightlyPrice.amountCents).toBe(10_000);

    await expect(adapter.save(duplicate)).rejects.toThrow(
      DuplicatePropertySlugError,
    );
  });
});
```

### Level 4: Inbound HTTP E2E Test (`test/<feature>.e2e-spec.ts`)

Remember that `Test.createTestingModule({ imports: [AppModule] })` does **not** run `src/main.ts`. Either:
- Register `DomainExceptionFilter` via `APP_FILTER` and global validation pipes via `APP_PIPE` inside `AppModule`, **or**
- Extract a shared `configureApp(app)` helper called by both `src/main.ts` and e2e tests.

```typescript
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('Properties HTTP Adapter (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /properties -> 201 and maps duplicate slug DomainError -> 409', async () => {
    const payload = {
      slug: 'bohio-mar',
      title: 'Bohío frente al mar',
      amountCents: 9500,
      currency: 'USD',
    };

    const created = await request(app.getHttpServer())
      .post('/properties')
      .send(payload)
      .expect(201);

    expect(created.body).toMatchObject({
      id: expect.any(String),
      slug: 'bohio-mar',
      price: { amountCents: 9500, currency: 'USD' },
      status: 'DRAFT',
    });

    const conflict = await request(app.getHttpServer())
      .post('/properties')
      .send(payload)
      .expect(409);

    expect(conflict.body).toMatchObject({
      statusCode: 409,
      code: 'PROPERTY_DUPLICATE_SLUG',
    });
  });

  it('GET /properties/:id -> 404 when PropertyNotFoundError is thrown', async () => {
    const res = await request(app.getHttpServer())
      .get('/properties/non-existent-id')
      .expect(404);

    expect(res.body).toMatchObject({
      statusCode: 404,
      code: 'PROPERTY_NOT_FOUND',
    });
  });
});
```
