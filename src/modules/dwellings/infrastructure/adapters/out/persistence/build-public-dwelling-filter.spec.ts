import { describe, expect, it } from 'vitest';
import type {
  DwellingListQuery,
} from '../../../../application/ports/out/dwelling-listing-repository.port.js';
import { buildPublicDwellingFilter } from './build-public-dwelling-filter.js';

describe('buildPublicDwellingFilter', () => {
  const now = new Date('2026-12-24T12:00:00.000Z');

  it('limits results to active, unexpired listings and applies popular/recent filters', () => {
    const filter = buildPublicDwellingFilter({
      page: 1,
      limit: 3,
      popular: 'true',
      recent: 'true',
    }, now);

    expect(filter).toMatchObject({
      publicationStatus: { $in: ['ACTIVE', null] },
      popular: true,
      createdAt: { $gte: new Date('2026-12-17T12:00:00.000Z') },
      $or: [
        { activeUntil: null },
        { activeUntil: { $gte: now } },
      ],
    });
  });

  it('preserves listing query semantics for type, rooms, province and boolean features', () => {
    const query: DwellingListQuery = {
      page: 1,
      limit: 3,
      listingType: 'venta',
      provinces: 'La Habana, Matanzas (Norte)',
      floor: 4,
      amountBedRoom: 4,
      garage: 'false',
      telephone: 'true',
      voltage: 'false',
      categories: 'casa,apartamento',
    };

    const filter = buildPublicDwellingFilter(query, now) as Record<
      string,
      unknown
    >;

    expect(filter.listingType).toEqual({ $in: ['venta', 'ambas'] });
    expect(filter['features.floor']).toEqual({ $gte: 4 });
    expect(filter['features.telephone']).toBe(true);
    expect(filter['features.meter']).toEqual({ $ne: '110-220v' });
    expect(filter['features.category']).toEqual({
      $in: ['casa', 'apartamento'],
    });
    expect(filter['location.province']).toEqual({
      $in: [
        /^La Habana$/i,
        /^Matanzas \(Norte\)$/i,
      ],
    });
    expect(filter.$and).toEqual([
      {
        details: {
          $elemMatch: {
            place: /^Cuartos$/i,
            amount: { $gte: 4 },
          },
        },
      },
      {
        details: {
          $not: {
            $elemMatch: {
              place: /^Garage$/i,
            },
          },
        },
      },
    ]);
  });
});
