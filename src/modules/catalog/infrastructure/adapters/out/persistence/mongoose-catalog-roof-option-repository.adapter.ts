import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { CatalogRoofOptionRepositoryPort } from '../../../../application/ports/out/catalog-roof-option-repository.port.js';
import { CatalogRoofOption } from '../../../../domain/entities/catalog-roof-option.entity.js';
import { CatalogRoofOptionOrmEntity } from './entities/catalog-roof-option.schema.js';
import { CatalogRoofOptionPersistenceMapper } from './mappers/catalog-roof-option-persistence.mapper.js';

@Injectable()
export class MongooseCatalogRoofOptionRepositoryAdapter
  implements CatalogRoofOptionRepositoryPort
{
  constructor(
    @InjectModel(CatalogRoofOptionOrmEntity.name)
    private readonly model: Model<CatalogRoofOptionOrmEntity>,
  ) {}

  async findEnabledOptions(): Promise<CatalogRoofOption[]> {
    const rows = await this.model
      .find({ enabled: true })
      .sort({ category: 1, order: 1, code: 1 })
      .lean()
      .exec();

    return rows.flatMap((row) => {
      const option = CatalogRoofOptionPersistenceMapper.toDomain(
        row as Record<string, unknown>,
      );
      return option ? [option] : [];
    });
  }
}
