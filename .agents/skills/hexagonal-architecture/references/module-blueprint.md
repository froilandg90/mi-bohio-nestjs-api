# Complete Hexagonal Module Blueprint (NestJS 12 ESM)

This blueprint shows a complete, idiomatic feature module (`src/modules/properties/`) following every project rule: pure `domain/`, pragmatic DI in `application/` (`@Injectable()` + `@Inject(SYMBOL)`), `import type` for port interfaces under `isolatedModules`, `.js` relative imports, separated persistence & HTTP models, and `<feature>.module.ts` wiring.

---

## 1. Domain Layer (`src/modules/properties/domain/`)

### `domain/value-objects/nightly-price.vo.ts`

```typescript
import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class InvalidNightlyPriceError extends DomainError {
  constructor(amountCents: number) {
    super({
      code: 'PROPERTY_INVALID_NIGHTLY_PRICE',
      kind: 'VALIDATION',
      message: `Nightly price must be a positive integer in cents, received ${amountCents}.`,
    });
  }
}

export class NightlyPrice {
  private constructor(
    public readonly amountCents: number,
    public readonly currency: 'USD' | 'CUP' | 'EUR',
  ) {}

  static create(amountCents: number, currency: 'USD' | 'CUP' | 'EUR'): NightlyPrice {
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      throw new InvalidNightlyPriceError(amountCents);
    }
    return new NightlyPrice(amountCents, currency);
  }

  equals(other: NightlyPrice): boolean {
    return this.amountCents === other.amountCents && this.currency === other.currency;
  }
}
```

### `domain/errors/property.errors.ts`

```typescript
import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class PropertyNotFoundError extends DomainError {
  constructor(propertyId: string) {
    super({
      code: 'PROPERTY_NOT_FOUND',
      kind: 'NOT_FOUND',
      message: `Property '${propertyId}' was not found.`,
    });
  }
}

export class DuplicatePropertySlugError extends DomainError {
  constructor(slug: string) {
    super({
      code: 'PROPERTY_DUPLICATE_SLUG',
      kind: 'CONFLICT',
      message: `A property with slug '${slug}' already exists.`,
    });
  }
}
```

### `domain/entities/property.entity.ts`

```typescript
import { randomUUID } from 'node:crypto';
import { DomainError } from '../../../../shared/domain/errors/domain.error.js';
import { NightlyPrice } from '../value-objects/nightly-price.vo.js';

export type PropertyStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface PropertyProps {
  id: string;
  hostId: string;
  slug: string;
  title: string;
  nightlyPrice: NightlyPrice;
  status: PropertyStatus;
  createdAt: Date;
}

export class Property {
  private constructor(private props: PropertyProps) {}

  /** Factory for new aggregates: enforces creation invariants and defaults. */
  static create(params: {
    hostId: string;
    slug: string;
    title: string;
    nightlyPrice: NightlyPrice;
    now?: Date;
  }): Property {
    const cleanTitle = params.title.trim();
    if (cleanTitle.length < 3) {
      throw new DomainError({
        code: 'PROPERTY_TITLE_TOO_SHORT',
        kind: 'VALIDATION',
        message: 'Property title must have at least 3 characters.',
      });
    }

    return new Property({
      id: randomUUID(),
      hostId: params.hostId,
      slug: params.slug.trim().toLowerCase(),
      title: cleanTitle,
      nightlyPrice: params.nightlyPrice,
      status: 'DRAFT',
      createdAt: params.now ?? new Date(),
    });
  }

  /** Rehydrates an existing aggregate from persistence without re-triggering creation logic. */
  static reconstitute(props: PropertyProps): Property {
    return new Property({ ...props });
  }

  publish(): void {
    if (this.props.status === 'ARCHIVED') {
      throw new DomainError({
        code: 'PROPERTY_ARCHIVED_CANNOT_PUBLISH',
        kind: 'INVARIANT',
        message: 'An archived property cannot be published.',
      });
    }
    this.props.status = 'PUBLISHED';
  }

  get id(): string {
    return this.props.id;
  }
  get hostId(): string {
    return this.props.hostId;
  }
  get slug(): string {
    return this.props.slug;
  }
  get title(): string {
    return this.props.title;
  }
  get nightlyPrice(): NightlyPrice {
    return this.props.nightlyPrice;
  }
  get status(): PropertyStatus {
    return this.props.status;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
}
```

---

## 2. Application Layer (`src/modules/properties/application/`)

### `application/ports/out/property-repository.port.ts`

```typescript
import type { Property } from '../../domain/entities/property.entity.js';

export const PROPERTY_REPOSITORY_PORT = Symbol('PROPERTY_REPOSITORY_PORT');

export interface PropertyRepositoryPort {
  save(property: Property): Promise<void>;
  findById(id: string): Promise<Property | null>;
  findBySlug(slug: string): Promise<Property | null>;
}
```

### `application/use-cases/create-property.use-case.ts`

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { Property } from '../../domain/entities/property.entity.js';
import { NightlyPrice } from '../../domain/value-objects/nightly-price.vo.js';
import { PROPERTY_REPOSITORY_PORT } from '../ports/out/property-repository.port.js';
import type { PropertyRepositoryPort } from '../ports/out/property-repository.port.js';

export interface CreatePropertyInput {
  hostId: string;
  slug: string;
  title: string;
  amountCents: number;
  currency: 'USD' | 'CUP' | 'EUR';
}

@Injectable()
export class CreatePropertyUseCase {
  constructor(
    @Inject(PROPERTY_REPOSITORY_PORT)
    private readonly propertyRepository: PropertyRepositoryPort,
  ) {}

  async execute(input: CreatePropertyInput): Promise<Property> {
    const price = NightlyPrice.create(input.amountCents, input.currency);
    const property = Property.create({
      hostId: input.hostId,
      slug: input.slug,
      title: input.title,
      nightlyPrice: price,
    });

    await this.propertyRepository.save(property);
    return property;
  }
}
```

### `application/use-cases/get-property-by-id.use-case.ts`

```typescript
import { Inject, Injectable } from '@nestjs/common';
import type { Property } from '../../domain/entities/property.entity.js';
import { PropertyNotFoundError } from '../../domain/errors/property.errors.js';
import { PROPERTY_REPOSITORY_PORT } from '../ports/out/property-repository.port.js';
import type { PropertyRepositoryPort } from '../ports/out/property-repository.port.js';

@Injectable()
export class GetPropertyByIdUseCase {
  constructor(
    @Inject(PROPERTY_REPOSITORY_PORT)
    private readonly propertyRepository: PropertyRepositoryPort,
  ) {}

  async execute(propertyId: string): Promise<Property> {
    const property = await this.propertyRepository.findById(propertyId);
    if (!property) {
      throw new PropertyNotFoundError(propertyId);
    }
    return property;
  }
}
```

---

## 3. Infrastructure Layer (`src/modules/properties/infrastructure/`)

### `infrastructure/adapters/out/persistence/mappers/property-persistence.mapper.ts`

```typescript
import { Property, type PropertyStatus } from '../../../../domain/entities/property.entity.js';
import { NightlyPrice } from '../../../../domain/value-objects/nightly-price.vo.js';

export interface PropertyPersistenceRecord {
  id: string;
  hostId: string;
  slug: string;
  title: string;
  priceCents: number;
  currency: 'USD' | 'CUP' | 'EUR';
  status: PropertyStatus;
  createdAt: Date;
}

export class PropertyPersistenceMapper {
  static toDomain(row: PropertyPersistenceRecord): Property {
    return Property.reconstitute({
      id: row.id,
      hostId: row.hostId,
      slug: row.slug,
      title: row.title,
      nightlyPrice: NightlyPrice.create(row.priceCents, row.currency),
      status: row.status,
      createdAt: row.createdAt,
    });
  }

  static toPersistence(entity: Property): PropertyPersistenceRecord {
    return {
      id: entity.id,
      hostId: entity.hostId,
      slug: entity.slug,
      title: entity.title,
      priceCents: entity.nightlyPrice.amountCents,
      currency: entity.nightlyPrice.currency,
      status: entity.status,
      createdAt: entity.createdAt,
    };
  }
}
```

### `infrastructure/adapters/out/persistence/property-repository.adapter.ts`

```typescript
import { Injectable } from '@nestjs/common';
import type { PropertyRepositoryPort } from '../../../application/ports/out/property-repository.port.js';
import type { Property } from '../../../domain/entities/property.entity.js';
import { DuplicatePropertySlugError } from '../../../domain/errors/property.errors.js';
import {
  PropertyPersistenceMapper,
  type PropertyPersistenceRecord,
} from './mappers/property-persistence.mapper.js';

@Injectable()
export class DrizzlePropertyRepositoryAdapter implements PropertyRepositoryPort {
  // Inject your Drizzle DB client (@InjectDrizzle()) or TypeORM Repository (@InjectRepository(...)) here.
  private readonly store = new Map<string, PropertyPersistenceRecord>();

  async save(property: Property): Promise<void> {
    const record = PropertyPersistenceMapper.toPersistence(property);
    try {
      // With a real DB: insert/upsert and let the DB enforce the unique slug index,
      // catching PostgreSQL 23505 / SQLite SQLITE_CONSTRAINT_UNIQUE in the catch block below.
      for (const existing of this.store.values()) {
        if (existing.slug === record.slug && existing.id !== record.id) {
          const err = Object.assign(new Error('Unique violation'), { code: '23505' });
          throw err;
        }
      }
      this.store.set(record.id, record);
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new DuplicatePropertySlugError(property.slug);
      }
      throw error;
    }
  }

  async findById(id: string): Promise<Property | null> {
    const row = this.store.get(id);
    return row ? PropertyPersistenceMapper.toDomain(row) : null;
  }

  async findBySlug(slug: string): Promise<Property | null> {
    for (const row of this.store.values()) {
      if (row.slug === slug) {
        return PropertyPersistenceMapper.toDomain(row);
      }
    }
    return null;
  }
}

function isUniqueConstraintViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: string; cause?: { code?: string } }).code
    ?? (error as { cause?: { code?: string } }).cause?.code;
  return code === '23505' || code === 'SQLITE_CONSTRAINT_UNIQUE';
}
```

### `infrastructure/adapters/in/http/dto/property.http-dto.ts`

```typescript
import type { Property } from '../../../../domain/entities/property.entity.js';

// If the app uses Zod + StandardSchemaValidationPipe:
// export const createPropertySchema = z.object({ ... });
// export type CreatePropertyRequest = z.infer<typeof createPropertySchema>;

export interface CreatePropertyRequestDto {
  slug: string;
  title: string;
  amountCents: number;
  currency: 'USD' | 'CUP' | 'EUR';
}

export interface PropertyResponseDto {
  id: string;
  hostId: string;
  slug: string;
  title: string;
  price: {
    amountCents: number;
    currency: string;
  };
  status: string;
  createdAt: string;
}

export function toPropertyResponseDto(property: Property): PropertyResponseDto {
  return {
    id: property.id,
    hostId: property.hostId,
    slug: property.slug,
    title: property.title,
    price: {
      amountCents: property.nightlyPrice.amountCents,
      currency: property.nightlyPrice.currency,
    },
    status: property.status,
    createdAt: property.createdAt.toISOString(),
  };
}
```

### `infrastructure/adapters/in/http/properties.controller.ts`

```typescript
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
// Value imports are mandatory for injected concrete Use Case classes!
import { CreatePropertyUseCase } from '../../../application/use-cases/create-property.use-case.js';
import { GetPropertyByIdUseCase } from '../../../application/use-cases/get-property-by-id.use-case.js';
import {
  toPropertyResponseDto,
  type CreatePropertyRequestDto,
  type PropertyResponseDto,
} from './dto/property.http-dto.js';

@Controller('properties')
export class PropertiesController {
  constructor(
    private readonly createProperty: CreatePropertyUseCase,
    private readonly getPropertyById: GetPropertyByIdUseCase,
  ) {}

  @Post()
  async create(
    @Body() body: CreatePropertyRequestDto, // Bind { schema: createPropertySchema } with StandardSchemaValidationPipe
  ): Promise<PropertyResponseDto> {
    // Replace hostId with @CurrentUser() user.id once @nestjs/authentication is enabled
    const property = await this.createProperty.execute({
      hostId: 'host-demo-id',
      slug: body.slug,
      title: body.title,
      amountCents: body.amountCents,
      currency: body.currency,
    });
    return toPropertyResponseDto(property);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<PropertyResponseDto> {
    const property = await this.getPropertyById.execute(id);
    return toPropertyResponseDto(property);
  }
}
```

---

## 4. Module Composition Root (`src/modules/properties/properties.module.ts`)

```typescript
import { Module } from '@nestjs/common';
import { PROPERTY_REPOSITORY_PORT } from './application/ports/out/property-repository.port.js';
import { CreatePropertyUseCase } from './application/use-cases/create-property.use-case.js';
import { GetPropertyByIdUseCase } from './application/use-cases/get-property-by-id.use-case.js';
import { PropertiesController } from './infrastructure/adapters/in/http/properties.controller.js';
import { DrizzlePropertyRepositoryAdapter } from './infrastructure/adapters/out/persistence/property-repository.adapter.js';

@Module({
  controllers: [PropertiesController],
  providers: [
    CreatePropertyUseCase,
    GetPropertyByIdUseCase,
    {
      provide: PROPERTY_REPOSITORY_PORT,
      useClass: DrizzlePropertyRepositoryAdapter,
    },
  ],
  // Export ONLY public Use Cases that other feature modules may invoke; NEVER export repositories!
  exports: [GetPropertyByIdUseCase],
})
export class PropertiesModule {}
```
