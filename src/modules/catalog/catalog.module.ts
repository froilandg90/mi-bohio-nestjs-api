import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CATALOG_PLAN_REPOSITORY_PORT,
  PLAN_PUBLICATION_CONFIG_PORT,
} from './application/ports/out/catalog-plan-repository.port.js';
import { CATALOG_CURRENCY_REPOSITORY_PORT } from './application/ports/out/catalog-currency-repository.port.js';
import { CATALOG_LOCATION_REPOSITORY_PORT } from './application/ports/out/catalog-location-repository.port.js';
import { CATALOG_ROOF_OPTION_REPOSITORY_PORT } from './application/ports/out/catalog-roof-option-repository.port.js';
import { ListCatalogLocationsUseCase } from './application/use-cases/list-catalog-locations.use-case.js';
import { ListCatalogCurrenciesUseCase } from './application/use-cases/list-catalog-currencies.use-case.js';
import { ListCatalogRoofOptionsUseCase } from './application/use-cases/list-catalog-roof-options.use-case.js';
import { GetPlanPublicationCapabilitiesUseCase } from './application/use-cases/get-plan-publication-capabilities.use-case.js';
import { ListVisibleCatalogPlansUseCase } from './application/use-cases/list-visible-catalog-plans.use-case.js';
import { CatalogController } from './infrastructure/adapters/in/http/catalog.controller.js';
import {
  CatalogRoofOptionOrmEntity,
  CatalogRoofOptionSchema,
} from './infrastructure/adapters/out/persistence/entities/catalog-roof-option.schema.js';
import {
  CatalogLocationOrmEntity,
  CatalogLocationSchema,
} from './infrastructure/adapters/out/persistence/entities/catalog-location.schema.js';
import {
  CatalogPlanOrmEntity,
  CatalogPlanSchema,
} from './infrastructure/adapters/out/persistence/entities/catalog-plan.schema.js';
import {
  CatalogCurrencyOrmEntity,
  CatalogCurrencySchema,
} from './infrastructure/adapters/out/persistence/entities/catalog-currency.schema.js';
import { MongooseCatalogCurrencyRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-catalog-currency-repository.adapter.js';
import { MongooseCatalogLocationRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-catalog-location-repository.adapter.js';
import { MongooseCatalogRoofOptionRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-catalog-roof-option-repository.adapter.js';
import { MongooseCatalogPlanRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-catalog-plan-repository.adapter.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CatalogLocationOrmEntity.name, schema: CatalogLocationSchema },
      { name: CatalogCurrencyOrmEntity.name, schema: CatalogCurrencySchema },
      { name: CatalogRoofOptionOrmEntity.name, schema: CatalogRoofOptionSchema },
      { name: CatalogPlanOrmEntity.name, schema: CatalogPlanSchema },
    ]),
  ],
  controllers: [CatalogController],
  providers: [
    GetPlanPublicationCapabilitiesUseCase,
    ListCatalogLocationsUseCase,
    ListCatalogCurrenciesUseCase,
    ListCatalogRoofOptionsUseCase,
    ListVisibleCatalogPlansUseCase,
    {
      provide: CATALOG_LOCATION_REPOSITORY_PORT,
      useClass: MongooseCatalogLocationRepositoryAdapter,
    },
    {
      provide: CATALOG_CURRENCY_REPOSITORY_PORT,
      useClass: MongooseCatalogCurrencyRepositoryAdapter,
    },
    {
      provide: CATALOG_ROOF_OPTION_REPOSITORY_PORT,
      useClass: MongooseCatalogRoofOptionRepositoryAdapter,
    },
    {
      provide: CATALOG_PLAN_REPOSITORY_PORT,
      useClass: MongooseCatalogPlanRepositoryAdapter,
    },
    {
      provide: PLAN_PUBLICATION_CONFIG_PORT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        freePlanActiveDays: configService.get<number>(
          'FREE_PLAN_ACTIVE_DAYS',
          30,
        ),
        freePlanPublicationWindowDays: configService.get<number>(
          'FREE_PLAN_PUBLICATION_WINDOW_DAYS',
          15,
        ),
      }),
    },
  ],
  exports: [
    GetPlanPublicationCapabilitiesUseCase,
    ListCatalogCurrenciesUseCase,
    ListCatalogRoofOptionsUseCase,
  ],
})
export class CatalogModule {}
