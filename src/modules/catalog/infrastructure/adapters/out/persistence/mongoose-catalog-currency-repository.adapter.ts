import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { CatalogCurrencyRepositoryPort } from '../../../../application/ports/out/catalog-currency-repository.port.js';
import { CatalogCurrency } from '../../../../domain/entities/catalog-currency.entity.js';
import { CatalogCurrencyOrmEntity } from './entities/catalog-currency.schema.js';
import { CatalogCurrencyPersistenceMapper } from './mappers/catalog-currency-persistence.mapper.js';

@Injectable()
export class MongooseCatalogCurrencyRepositoryAdapter
  implements CatalogCurrencyRepositoryPort
{
  constructor(
    @InjectModel(CatalogCurrencyOrmEntity.name)
    private readonly model: Model<CatalogCurrencyOrmEntity>,
  ) {}

  async findAll(): Promise<CatalogCurrency[]> {
    const rows = await this.model
      .find({})
      .sort({ order: 1, code: 1 })
      .lean()
      .exec();

    return rows.flatMap((row) => {
      const currency = CatalogCurrencyPersistenceMapper.toDomain(
        row as Record<string, unknown>,
      );
      return currency ? [currency] : [];
    });
  }
}
