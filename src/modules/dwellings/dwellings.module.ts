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

@Module({
  imports: [
    CatalogModule,
    UsersModule,
    MongooseModule.forFeature([
      { name: DwellingOrmEntity.name, schema: DwellingSchema },
    ]),
  ],
  controllers: [DwellingsController],
  providers: [
    ListPublicDwellingsUseCase,
    ListMyDwellingsUseCase,
    GetDwellingPublicationEligibilityUseCase,
    DeleteUserDwellingsUseCase,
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
      useClass: CloudinaryImageStorageAdapter,
    },
  ],
  exports: [DeleteUserDwellingsUseCase],
})
export class DwellingsModule {}
