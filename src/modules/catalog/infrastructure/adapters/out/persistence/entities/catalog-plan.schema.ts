import { Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type CatalogPlanDocument = HydratedDocument<CatalogPlanOrmEntity>;

@Schema({
  collection: 'catalog_plans',
  strict: false,
  versionKey: false,
  autoIndex: false,
})
export class CatalogPlanOrmEntity {
  plan!: string;
  capabilities?: {
    publications?: {
      included?: number | null;
    };
  };

  [key: string]: unknown;
}

export const CatalogPlanSchema =
  SchemaFactory.createForClass(CatalogPlanOrmEntity);
