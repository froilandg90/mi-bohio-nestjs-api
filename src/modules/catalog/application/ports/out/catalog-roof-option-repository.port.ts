import type { CatalogRoofOption } from '../../../domain/entities/catalog-roof-option.entity.js';

export const CATALOG_ROOF_OPTION_REPOSITORY_PORT = Symbol(
  'CATALOG_ROOF_OPTION_REPOSITORY_PORT',
);

export interface CatalogRoofOptionRepositoryPort {
  findEnabledOptions(): Promise<CatalogRoofOption[]>;
}
