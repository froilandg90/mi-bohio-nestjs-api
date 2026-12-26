import type {
  DwellingListQuery,
} from '../../../../application/ports/out/dwelling-listing-repository.port.js';

export function buildPublicDwellingFilter(
  query: DwellingListQuery,
  now: Date = new Date(),
): Record<string, unknown> {
  return buildDwellingFilter(query, now, { kind: 'public' });
}

export function buildMyDwellingsFilter(
  query: DwellingListQuery,
  ownerEmail: string,
  now: Date = new Date(),
): Record<string, unknown> {
  return buildDwellingFilter(query, now, { kind: 'owner', email: ownerEmail });
}

function buildDwellingFilter(
  query: DwellingListQuery,
  now: Date,
  scope: { kind: 'public' } | { kind: 'owner'; email: string },
): Record<string, unknown> {
  const filter: Record<string, unknown> = scope.kind === 'public'
    ? { publicationStatus: { $in: ['ACTIVE', null] } }
    : { 'user.email': scope.email };
  const detailFilters: Record<string, unknown>[] = [];

  const addDetailFilter = (
    place: string,
    enabled: 'true' | 'false' | undefined,
  ) => {
    if (enabled === undefined) {
      return;
    }

    const condition = {
      $elemMatch: { place: new RegExp(`^${place}$`, 'i') },
    };
    detailFilters.push({
      details: enabled === 'true' ? condition : { $not: condition },
    });
  };

  if (query.popular !== undefined) {
    filter.popular = query.popular === 'true';
  }
  if (query.recent === 'true') {
    filter.createdAt = { $gte: new Date(now.getTime() - 7 * 86_400_000) };
  }
  if (query.search && query.search.trim().length > 2) {
    filter.$text = { $search: query.search.trim() };
  }
  if (query.listingType) {
    filter.listingType = query.listingType === 'ambas'
      ? { $in: ['venta', 'permuta', 'ambas'] }
      : { $in: [query.listingType, 'ambas'] };
  }
  if (query.price !== undefined) {
    filter.price = { $lte: query.price };
  }
  if (query.currency) {
    filter.currency = query.currency;
  }
  if (query.provinces) {
    filter['location.province'] = {
      $in: query.provinces
        .split(',')
        .map((province) =>
          new RegExp(`^${escapeRegex(province.trim())}$`, 'i')
        ),
    };
  }
  if (query.floor !== undefined) {
    filter['features.floor'] = query.floor >= 4 ? { $gte: 4 } : query.floor;
  }
  if (query.amountBedRoom !== undefined) {
    detailFilters.push({
      details: {
        $elemMatch: {
          place: /^Cuartos$/i,
          amount: query.amountBedRoom >= 4
            ? { $gte: query.amountBedRoom }
            : query.amountBedRoom,
        },
      },
    });
  }

  addDetailFilter('Garage', query.garage);
  for (const [field, value] of [
    ['telephone', query.telephone],
    ['internet', query.internet],
    ['cesspool', query.cesspool],
  ] as const) {
    if (value !== undefined) {
      filter[`features.${field}`] = value === 'true';
    }
  }
  addDetailFilter('Patio', query.yard);
  if (query.voltage !== undefined) {
    filter['features.meter'] = query.voltage === 'true'
      ? '110-220v'
      : { $ne: '110-220v' };
  }
  addDetailFilter('Portal', query.porch);
  if (query.categories) {
    filter['features.category'] = { $in: query.categories.split(',') };
  }
  if (detailFilters.length > 0) {
    filter.$and = detailFilters;
  }

  if (scope.kind === 'public') {
    filter.$or = [{ activeUntil: null }, { activeUntil: { $gte: now } }];
  }

  return filter;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
