import { Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type CatalogRoofOptionDocument =
  HydratedDocument<CatalogRoofOptionOrmEntity>;

@Schema({
  collection: 'catalogroofoptions',
  strict: false,
  versionKey: false,
  autoIndex: false,
})
export class CatalogRoofOptionOrmEntity {
  category!: string;
  code!: string;
  label!: string;
  enabled!: boolean;
  order!: number;

  [key: string]: unknown;
}

export const CatalogRoofOptionSchema =
  SchemaFactory.createForClass(CatalogRoofOptionOrmEntity);
