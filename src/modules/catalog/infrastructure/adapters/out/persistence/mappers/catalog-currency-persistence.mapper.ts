import { CatalogCurrency } from '../../../../../domain/entities/catalog-currency.entity.js';

export class CatalogCurrencyPersistenceMapper {
  static toDomain(row: Record<string, unknown>): CatalogCurrency | null {
    if (typeof row.code !== 'string' || typeof row.name !== 'string') {
      return null;
    }

    return CatalogCurrency.reconstitute({
      code: row.code,
      name: row.name,
      enabled: typeof row.enabled === 'boolean' ? row.enabled : true,
    });
  }
}
