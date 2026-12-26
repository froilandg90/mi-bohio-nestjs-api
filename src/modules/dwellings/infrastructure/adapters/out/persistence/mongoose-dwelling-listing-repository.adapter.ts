import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type {
  DwellingListPage,
  DwellingListQuery,
  DwellingListingRepositoryPort,
} from '../../../../application/ports/out/dwelling-listing-repository.port.js';
import { DwellingOrmEntity } from './entities/dwelling.schema.js';
import {
  buildMyDwellingsFilter,
  buildPublicDwellingFilter,
} from './build-public-dwelling-filter.js';
import { DwellingListingPersistenceMapper } from './mappers/dwelling-listing-persistence.mapper.js';

@Injectable()
export class MongooseDwellingListingRepositoryAdapter
  implements DwellingListingRepositoryPort
{
  constructor(
    @InjectModel(DwellingOrmEntity.name)
    private readonly model: Model<DwellingOrmEntity>,
  ) {}

  async listPublic(query: DwellingListQuery): Promise<DwellingListPage> {
    const filter = buildPublicDwellingFilter(query);
    return this.listWithFilter(query, filter);
  }

  async listOwnedByEmail(
    ownerEmail: string,
    query: DwellingListQuery,
  ): Promise<DwellingListPage> {
    const filter = buildMyDwellingsFilter(query, ownerEmail);
    return this.listWithFilter(query, filter);
  }

  private async listWithFilter(
    query: DwellingListQuery,
    filter: Record<string, unknown>,
  ): Promise<DwellingListPage> {
    const [total, rows] = await Promise.all([
      // The persisted dwelling schema is intentionally loose to read legacy
      // documents; Mongoose 9 does not export its internal QueryFilter type.
      this.model.countDocuments(filter as never).exec(),
      this.model
        .find(filter as never)
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean()
        .exec(),
    ]);

    return {
      data: rows.map((row) =>
        DwellingListingPersistenceMapper.toDomain(
          row as Record<string, unknown> & { _id: unknown },
        )
      ),
      total,
      totalPages: Math.ceil(total / query.limit),
      currentPage: query.page,
    };
  }
}
