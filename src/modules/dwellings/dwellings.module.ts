import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/catalog.module.js';
import { UsersModule } from '../users/users.module.js';
import {
  DWELLING_LISTING_REPOSITORY_PORT,
} from './application/ports/out/dwelling-listing-repository.port.js';
import { ListPublicDwellingsUseCase } from './application/use-cases/list-public-dwellings.use-case.js';
import { ListMyDwellingsUseCase } from './application/use-cases/list-my-dwellings.use-case.js';
import { GetDwellingPublicationEligibilityUseCase } from './application/use-cases/get-dwelling-publication-eligibility.use-case.js';
import { DeleteUserDwellingsUseCase } from './application/use-cases/delete-user-dwellings.use-case.js';
import {
  DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT,
  PUBLICATION_ACCOUNT_LOOKUP_PORT,
} from './application/ports/out/publication-eligibility.port.js';
import { DwellingsController } from './infrastructure/adapters/in/http/dwellings.controller.js';
import {
  DwellingOrmEntity,
  DwellingSchema,
} from './infrastructure/adapters/out/persistence/entities/dwelling.schema.js';
import { MongooseDwellingListingRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-dwelling-listing-repository.adapter.js';
import { MongooseDwellingPublicationEligibilityRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-dwelling-publication-eligibility-repository.adapter.js';
import { InProcessPublicationAccountLookupAdapter } from './infrastructure/adapters/out/users/in-process-publication-account-lookup.adapter.js';
import { DWELLING_ACCOUNT_DELETION_REPOSITORY_PORT, DWELLING_IMAGE_STORAGE_PORT } from './application/ports/out/dwelling-account-deletion.port.js';
import { MongooseDwellingAccountDeletionAdapter } from './infrastructure/adapters/out/persistence/mongoose-dwelling-account-deletion.adapter.js';
import { CloudinaryImageStorageAdapter } from './infrastructure/adapters/out/cloudinary/cloudinary-image-storage.adapter.js';
import {
  DWELLING_DETAIL_REPOSITORY_PORT,
} from './application/ports/out/dwelling-detail.port.js';
import {
  DWELLING_CATALOG_LOOKUP_PORT,
  DWELLING_CREATE_REPOSITORY_PORT,
  DWELLING_IMAGE_UPLOAD_PORT,
  DWELLING_OWNER_LOOKUP_PORT,
} from './application/ports/out/dwelling-creation.port.js';
import {
  DWELLING_LIKE_REPOSITORY_PORT,
} from './application/ports/out/dwelling-interaction.port.js';
import { GetDwellingDetailUseCase } from './application/use-cases/get-dwelling-detail.use-case.js';
import { GetDwellingLikeUseCase } from './application/use-cases/get-dwelling-like.use-case.js';
import { ToggleDwellingLikeUseCase } from './application/use-cases/toggle-dwelling-like.use-case.js';
import { CreateDwellingUseCase } from './application/use-cases/create-dwelling.use-case.js';
import {
  DwellingLikeOrmEntity,
  DwellingLikeSchema,
} from './infrastructure/adapters/out/persistence/entities/dwelling-like.schema.js';
import {
  DwellingViewOrmEntity,
  DwellingViewSchema,
} from './infrastructure/adapters/out/persistence/entities/dwelling-view.schema.js';
import { MongooseDwellingDetailRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-dwelling-detail-repository.adapter.js';
import { MongooseDwellingLikeRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-dwelling-like-repository.adapter.js';
import { MongooseDwellingCreateRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-dwelling-create-repository.adapter.js';
import { InProcessDwellingCatalogLookupAdapter } from './infrastructure/adapters/out/catalog/in-process-dwelling-catalog-lookup.adapter.js';
import { InProcessDwellingOwnerLookupAdapter } from './infrastructure/adapters/out/users/in-process-dwelling-owner-lookup.adapter.js';

@Module({
  imports: [
    CatalogModule,
    UsersModule,
    MongooseModule.forFeature([
      { name: DwellingOrmEntity.name, schema: DwellingSchema },
      { name: DwellingLikeOrmEntity.name, schema: DwellingLikeSchema },
      { name: DwellingViewOrmEntity.name, schema: DwellingViewSchema },
    ]),
  ],
  controllers: [DwellingsController],
  providers: [
    CloudinaryImageStorageAdapter,
    ListPublicDwellingsUseCase,
    ListMyDwellingsUseCase,
    GetDwellingPublicationEligibilityUseCase,
    DeleteUserDwellingsUseCase,
    GetDwellingDetailUseCase,
    GetDwellingLikeUseCase,
    ToggleDwellingLikeUseCase,
    CreateDwellingUseCase,
    {
      provide: DWELLING_LISTING_REPOSITORY_PORT,
      useClass: MongooseDwellingListingRepositoryAdapter,
    },
    {
      provide: DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT,
      useClass: MongooseDwellingPublicationEligibilityRepositoryAdapter,
    },
    {
      provide: PUBLICATION_ACCOUNT_LOOKUP_PORT,
      useClass: InProcessPublicationAccountLookupAdapter,
    },
    {
      provide: DWELLING_ACCOUNT_DELETION_REPOSITORY_PORT,
      useClass: MongooseDwellingAccountDeletionAdapter,
    },
    {
      provide: DWELLING_IMAGE_STORAGE_PORT,
      useExisting: CloudinaryImageStorageAdapter,
    },
    {
      provide: DWELLING_IMAGE_UPLOAD_PORT,
      useExisting: CloudinaryImageStorageAdapter,
    },
    {
      provide: DWELLING_DETAIL_REPOSITORY_PORT,
      useClass: MongooseDwellingDetailRepositoryAdapter,
    },
    {
      provide: DWELLING_LIKE_REPOSITORY_PORT,
      useClass: MongooseDwellingLikeRepositoryAdapter,
    },
    {
      provide: DWELLING_CREATE_REPOSITORY_PORT,
      useClass: MongooseDwellingCreateRepositoryAdapter,
    },
    {
      provide: DWELLING_CATALOG_LOOKUP_PORT,
      useClass: InProcessDwellingCatalogLookupAdapter,
    },
    {
      provide: DWELLING_OWNER_LOOKUP_PORT,
      useClass: InProcessDwellingOwnerLookupAdapter,
    },
  ],
  exports: [DeleteUserDwellingsUseCase],
})
export class DwellingsModule {}
