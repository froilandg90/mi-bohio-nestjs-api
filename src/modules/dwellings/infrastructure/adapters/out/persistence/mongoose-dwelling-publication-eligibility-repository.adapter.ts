import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { DwellingPublicationEligibilityRepositoryPort } from '../../../../application/ports/out/publication-eligibility.port.js';
import { DwellingOrmEntity } from './entities/dwelling.schema.js';

@Injectable()
export class MongooseDwellingPublicationEligibilityRepositoryAdapter
  implements DwellingPublicationEligibilityRepositoryPort
{
  constructor(
    @InjectModel(DwellingOrmEntity.name)
    private readonly model: Model<DwellingOrmEntity>,
  ) {}

  countActiveFeaturedListings(
    userId: string,
    referenceDate: Date,
  ): Promise<number> {
    return this.model.countDocuments({
      'user.id': userId,
      publicationStatus: 'ACTIVE',
      publicationSource: 'FEATURED_PLAN',
      $or: [
        { activeUntil: null },
        { activeUntil: { $gte: referenceDate } },
      ],
    } as never).exec();
  }

  countListingsCreatedSince(userId: string, startedAt: Date): Promise<number> {
    return this.model.countDocuments({
      'user.id': userId,
      createdAt: { $gte: startedAt },
    } as never).exec();
  }
}
