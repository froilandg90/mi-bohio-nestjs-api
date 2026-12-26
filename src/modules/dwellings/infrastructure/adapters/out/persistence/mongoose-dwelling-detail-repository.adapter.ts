import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { DwellingDetailRepositoryPort } from '../../../../application/ports/out/dwelling-detail.port.js';
import { DwellingOrmEntity } from './entities/dwelling.schema.js';
import { DwellingViewOrmEntity } from './entities/dwelling-view.schema.js';
import { DwellingListingPersistenceMapper } from './mappers/dwelling-listing-persistence.mapper.js';

@Injectable()
export class MongooseDwellingDetailRepositoryAdapter
  implements DwellingDetailRepositoryPort
{
  constructor(
    @InjectModel(DwellingOrmEntity.name)
    private readonly dwellings: Model<DwellingOrmEntity>,
    @InjectModel(DwellingViewOrmEntity.name)
    private readonly views: Model<DwellingViewOrmEntity>,
  ) {}

  async findById(id: string) {
    const row = await this.dwellings.findById(id).lean().exec();
    return row
      ? DwellingListingPersistenceMapper.toDomain(
          row as Record<string, unknown> & { _id: unknown },
        )
      : null;
  }

  async recordViewOnce(dwellingId: string, userId: string): Promise<number> {
    try {
      await this.views.create({ dwellingId, userId });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return this.currentViewsCount(dwellingId);
      }
      throw error;
    }

    const updated = await this.dwellings
      .findByIdAndUpdate(
        dwellingId,
        { $inc: { viewsCount: 1 } },
        { returnDocument: 'after', projection: { viewsCount: 1 } },
      )
      .lean()
      .exec();
    return Number(updated?.viewsCount ?? 0);
  }

  private async currentViewsCount(dwellingId: string): Promise<number> {
    const row = await this.dwellings
      .findById(dwellingId)
      .select({ viewsCount: 1 })
      .lean()
      .exec();
    return Number(row?.viewsCount ?? 0);
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
