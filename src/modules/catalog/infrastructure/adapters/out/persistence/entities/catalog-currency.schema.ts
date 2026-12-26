import { Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type CatalogCurrencyDocument =
  HydratedDocument<CatalogCurrencyOrmEntity>;

@Schema({
  collection: 'catalog_currencies',
  strict: false,
  versionKey: false,
  autoIndex: false,
})
export class CatalogCurrencyOrmEntity {
  code!: string;
  name!: string;
  enabled?: boolean;
  order?: number;

  [key: string]: unknown;
}

export const CatalogCurrencySchema =
  SchemaFactory.createForClass(CatalogCurrencyOrmEntity);
