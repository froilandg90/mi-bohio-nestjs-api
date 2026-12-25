import { describe, expect, it } from 'vitest';
import { SearchPreference } from './search-preference.entity.js';

describe('SearchPreference', () => {
  const now = new Date('2026-12-24T12:00:00.000Z');

  it('projects expired active preferences without changing the source record', () => {
    const preference = SearchPreference.reconstitute({
      id: '66f000000000000000000001',
      status: 'ACTIVE',
      paidExpiresAt: new Date('2026-12-23T12:00:00.000Z'),
      notificationWindows: [],
      provinces: null,
      towns: undefined,
      categories: ['casa'],
    });

    expect(preference.toPrimitives(now)).toMatchObject({
      status: 'EXPIRED',
      notificationWindows: [
        { period: 'MORNING', startTime: '01:00', endTime: '11:59' },
      ],
      provinces: [],
      towns: [],
      categories: ['casa'],
    });
    expect(preference.toPrimitives(now).status).toBe('EXPIRED');
  });

  it('keeps preferences that are not active or not yet expired', () => {
    const active = SearchPreference.reconstitute({
      id: '66f000000000000000000002',
      status: 'ACTIVE',
      paidExpiresAt: new Date('2026-12-25T12:00:00.000Z'),
      notificationWindows: [{ period: 'EVENING' }],
    });
    const paused = SearchPreference.reconstitute({
      id: '66f000000000000000000003',
      status: 'PAUSED',
      paidExpiresAt: new Date('2026-12-20T12:00:00.000Z'),
      notificationWindows: 'invalid',
    });

    expect(active.toPrimitives(now)).toMatchObject({
      status: 'ACTIVE',
      notificationWindows: [{ period: 'EVENING' }],
    });
    expect(paused.toPrimitives(now)).toMatchObject({
      status: 'PAUSED',
      notificationWindows: [
        { period: 'MORNING', startTime: '01:00', endTime: '11:59' },
      ],
    });
  });
});
