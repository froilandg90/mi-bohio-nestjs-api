import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DWELLING_LISTING_REPOSITORY_PORT,
} from './application/ports/out/dwelling-listing-repository.port.js';
import { ListPublicDwellingsUseCase } from './application/use-cases/list-public-dwellings.use-case.js';
import { ListMyDwellingsUseCase } from './application/use-cases/list-my-dwellings.use-case.js';
import { DwellingsController } from './infrastructure/adapters/in/http/dwellings.controller.js';
import {
  DwellingOrmEntity,
  DwellingSchema,
} from './infrastructure/adapters/out/persistence/entities/dwelling.schema.js';
import { MongooseDwellingListingRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-dwelling-listing-repository.adapter.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DwellingOrmEntity.name, schema: DwellingSchema },
    ]),
  ],
  controllers: [DwellingsController],
  providers: [
    ListPublicDwellingsUseCase,
    ListMyDwellingsUseCase,
    {
      provide: DWELLING_LISTING_REPOSITORY_PORT,
      useClass: MongooseDwellingListingRepositoryAdapter,
    },
  ],
})
export class DwellingsModule {}
