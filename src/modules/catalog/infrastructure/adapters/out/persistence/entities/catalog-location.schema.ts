import { Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type CatalogLocationDocument =
  HydratedDocument<CatalogLocationOrmEntity>;

@Schema({
  collection: 'catalog_locations',
  strict: false,
  versionKey: false,
  autoIndex: false,
})
export class CatalogLocationOrmEntity {
  province!: string;
  towns?: Array<{
    name: string;
    divisions?: string[];
  }>;
  order?: number;

  [key: string]: unknown;
}

export const CatalogLocationSchema =
  SchemaFactory.createForClass(CatalogLocationOrmEntity);
