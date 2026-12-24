import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { CatalogPlanRepositoryPort } from '../../../../application/ports/out/catalog-plan-repository.port.js';
import { CatalogPlanOrmEntity } from './entities/catalog-plan.schema.js';

@Injectable()
export class MongooseCatalogPlanRepositoryAdapter
  implements CatalogPlanRepositoryPort
{
  constructor(
    @InjectModel(CatalogPlanOrmEntity.name)
    private readonly model: Model<CatalogPlanOrmEntity>,
  ) {}

  async findPublicationAllowance(
    plan: string,
  ): Promise<{ included?: number | null } | null> {
    const row = await this.model
      .findOne({ plan })
      .select('capabilities.publications.included')
      .lean()
      .exec();
    if (!row) {
      return null;
    }

    return {
      included: row.capabilities?.publications?.included,
    };
  }
}
