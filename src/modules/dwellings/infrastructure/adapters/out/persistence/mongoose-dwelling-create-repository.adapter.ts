import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { DwellingCreateRepositoryPort } from '../../../../application/ports/out/dwelling-creation.port.js';
import type { Dwelling } from '../../../../domain/entities/dwelling.entity.js';
import { DwellingOrmEntity } from './entities/dwelling.schema.js';
import { DwellingListingPersistenceMapper } from './mappers/dwelling-listing-persistence.mapper.js';
import { DwellingWritePersistenceMapper } from './mappers/dwelling-write-persistence.mapper.js';

@Injectable()
export class MongooseDwellingCreateRepositoryAdapter
  implements DwellingCreateRepositoryPort
{
  constructor(
    @InjectModel(DwellingOrmEntity.name)
    private readonly model: Model<DwellingOrmEntity>,
  ) {}

  async create(dwelling: Dwelling) {
    const created = await this.model.create(
      DwellingWritePersistenceMapper.toPersistence(dwelling),
    );
    return DwellingListingPersistenceMapper.toDomain(
      created.toObject() as Record<string, unknown> & { _id: unknown },
    );
  }
}
