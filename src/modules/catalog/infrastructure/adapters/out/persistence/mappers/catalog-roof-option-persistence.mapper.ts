import { CatalogRoofOption } from '../../../../../domain/entities/catalog-roof-option.entity.js';

export class CatalogRoofOptionPersistenceMapper {
  static toDomain(row: Record<string, unknown>): CatalogRoofOption | null {
    if (
      typeof row.category !== 'string' ||
      typeof row.code !== 'string' ||
      typeof row.label !== 'string' ||
      typeof row.enabled !== 'boolean'
    ) {
      return null;
    }

    return CatalogRoofOption.reconstitute({
      category: row.category,
      code: row.code,
      label: row.label,
      enabled: row.enabled,
    });
  }
}
