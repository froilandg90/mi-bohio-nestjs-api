import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { CatalogLocationRepositoryPort } from '../../../../application/ports/out/catalog-location-repository.port.js';
import { CatalogLocation } from '../../../../domain/entities/catalog-location.entity.js';
import { CatalogLocationOrmEntity } from './entities/catalog-location.schema.js';
import { CatalogLocationPersistenceMapper } from './mappers/catalog-location-persistence.mapper.js';

@Injectable()
export class MongooseCatalogLocationRepositoryAdapter
  implements CatalogLocationRepositoryPort
{
  constructor(
    @InjectModel(CatalogLocationOrmEntity.name)
    private readonly model: Model<CatalogLocationOrmEntity>,
  ) {}

  async findByProvince(province?: string): Promise<CatalogLocation[]> {
    const filter: { province?: RegExp } = {};
    if (province !== undefined) {
      filter.province = new RegExp(`^${escapeRegex(province)}$`, 'i');
    }

    const rows = await this.model
      .find(filter)
      .sort({ order: 1, province: 1 })
      .lean()
      .exec();

    return rows.flatMap((row) => {
      const location = CatalogLocationPersistenceMapper.toDomain(
        row as Record<string, unknown>,
      );
      return location ? [location] : [];
    });
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
