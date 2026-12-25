import { NotificationDelivery } from '../../../../../domain/entities/notification-delivery.entity.js';
import { SearchPreference } from '../../../../../domain/entities/search-preference.entity.js';

export class NotificationReadPersistenceMapper {
  static toDelivery(
    row: Record<string, unknown> & { _id: unknown },
  ): NotificationDelivery {
    return NotificationDelivery.reconstitute(mapDocument(row));
  }

  static toSearchPreference(
    row: Record<string, unknown> & { _id: unknown },
  ): SearchPreference {
    return SearchPreference.reconstitute(mapDocument(row));
  }
}

function mapDocument(
  row: Record<string, unknown> & { _id: unknown },
): Record<string, unknown> & { id: string } {
  const { _id, ...fields } = row;
  return omitNullValues({
    ...fields,
    id: String(_id),
  }) as Record<string, unknown> & { id: string };
}

function omitNullValues(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(omitNullValues);
  }
  if (
    typeof value !== 'object' ||
    value === null ||
    value instanceof Date ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, child]) => child !== null)
      .map(([key, child]) => [key, omitNullValues(child)]),
  );
}
