import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Connection, Model } from 'mongoose';
import type { DwellingMutationRepositoryPort } from '../../../../application/ports/out/dwelling-mutation-repository.port.js';
import type { DwellingListing } from '../../../../domain/entities/dwelling-listing.entity.js';
import { DwellingOrmEntity } from './entities/dwelling.schema.js';
import { DwellingListingPersistenceMapper } from './mappers/dwelling-listing-persistence.mapper.js';

@Injectable()
export class MongooseDwellingMutationRepositoryAdapter
  implements DwellingMutationRepositoryPort
{
  constructor(
    @InjectModel(DwellingOrmEntity.name)
    private readonly dwellings: Model<DwellingOrmEntity>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async findById(id: string): Promise<DwellingListing | null> {
    const row = await this.dwellings.findById(id).lean().exec();
    return row
      ? DwellingListingPersistenceMapper.toDomain(
          row as Record<string, unknown> & { _id: unknown },
        )
      : null;
  }

  async updateOwned(
    id: string,
    userId: string,
    changes: Record<string, unknown>,
  ): Promise<DwellingListing | null> {
    const row = await this.dwellings
      .findOneAndUpdate(
        { _id: new Types.ObjectId(id), 'user.id': userId } as never,
        { $set: changes } as never,
        { returnDocument: 'after', runValidators: true },
      )
      .lean()
      .exec();
    return row
      ? DwellingListingPersistenceMapper.toDomain(
          row as Record<string, unknown> & { _id: unknown },
        )
      : null;
  }

  async deleteOwned(id: string, userId: string): Promise<boolean> {
    const dwellingId = new Types.ObjectId(id);
    const deleted = await this.dwellings
      .deleteOne({ _id: dwellingId, 'user.id': userId } as never)
      .exec();
    if (deleted.deletedCount === 0) {
      return false;
    }

    await Promise.all([
      this.connection.collection('dwellinglikes').deleteMany({ dwellingId }),
      this.connection.collection('dwellingviews').deleteMany({ dwellingId }),
    ]);
    return true;
  }
}
