import type { CatalogLocation } from '../../../domain/entities/catalog-location.entity.js';

export const CATALOG_LOCATION_REPOSITORY_PORT = Symbol(
  'CATALOG_LOCATION_REPOSITORY_PORT',
);

export interface CatalogLocationRepositoryPort {
  findByProvince(province?: string): Promise<CatalogLocation[]>;
}
