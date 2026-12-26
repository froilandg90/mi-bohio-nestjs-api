import type { CatalogCurrency } from '../../../domain/entities/catalog-currency.entity.js';

export const CATALOG_CURRENCY_REPOSITORY_PORT = Symbol(
  'CATALOG_CURRENCY_REPOSITORY_PORT',
);

export interface CatalogCurrencyRepositoryPort {
  findAll(): Promise<CatalogCurrency[]>;
}
