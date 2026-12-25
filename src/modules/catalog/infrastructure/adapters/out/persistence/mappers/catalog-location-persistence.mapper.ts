import { CatalogLocation } from '../../../../../domain/entities/catalog-location.entity.js';
import type {
  CatalogLocationProps,
  CatalogLocationTownProps,
} from '../../../../../domain/entities/catalog-location.entity.js';

export class CatalogLocationPersistenceMapper {
  static toDomain(row: Record<string, unknown>): CatalogLocation | null {
    if (typeof row.province !== 'string') {
      return null;
    }

    const props: CatalogLocationProps = {
      province: row.province,
      towns: Array.isArray(row.towns)
        ? row.towns.flatMap((value): CatalogLocationTownProps[] => {
            if (!isRecord(value) || typeof value.name !== 'string') {
              return [];
            }

            return [{
              name: value.name,
              divisions: Array.isArray(value.divisions)
                ? value.divisions.filter(
                    (division): division is string =>
                      typeof division === 'string',
                  )
                : [],
            }];
          })
        : [],
    };

    return CatalogLocation.reconstitute(props);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
