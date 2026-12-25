import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CATALOG_PLAN_REPOSITORY_PORT,
  PLAN_PUBLICATION_CONFIG_PORT,
} from './application/ports/out/catalog-plan-repository.port.js';
import { CATALOG_LOCATION_REPOSITORY_PORT } from './application/ports/out/catalog-location-repository.port.js';
import { ListCatalogLocationsUseCase } from './application/use-cases/list-catalog-locations.use-case.js';
import { GetPlanPublicationCapabilitiesUseCase } from './application/use-cases/get-plan-publication-capabilities.use-case.js';
import { ListVisibleCatalogPlansUseCase } from './application/use-cases/list-visible-catalog-plans.use-case.js';
import { CatalogController } from './infrastructure/adapters/in/http/catalog.controller.js';
import {
  CatalogLocationOrmEntity,
  CatalogLocationSchema,
} from './infrastructure/adapters/out/persistence/entities/catalog-location.schema.js';
import {
  CatalogPlanOrmEntity,
  CatalogPlanSchema,
} from './infrastructure/adapters/out/persistence/entities/catalog-plan.schema.js';
import { MongooseCatalogLocationRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-catalog-location-repository.adapter.js';
import { MongooseCatalogPlanRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-catalog-plan-repository.adapter.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CatalogLocationOrmEntity.name, schema: CatalogLocationSchema },
      { name: CatalogPlanOrmEntity.name, schema: CatalogPlanSchema },
    ]),
  ],
  controllers: [CatalogController],
  providers: [
    GetPlanPublicationCapabilitiesUseCase,
    ListCatalogLocationsUseCase,
    ListVisibleCatalogPlansUseCase,
    {
      provide: CATALOG_LOCATION_REPOSITORY_PORT,
      useClass: MongooseCatalogLocationRepositoryAdapter,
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
  exports: [GetPlanPublicationCapabilitiesUseCase],
})
export class CatalogModule {}
