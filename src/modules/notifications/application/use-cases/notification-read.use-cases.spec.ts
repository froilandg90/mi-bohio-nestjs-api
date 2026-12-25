import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationReadRepositoryPort } from '../ports/out/notification-read-repository.port.js';
import { NotificationDelivery } from '../../domain/entities/notification-delivery.entity.js';
import { SearchPreference } from '../../domain/entities/search-preference.entity.js';
import { GetNotificationDeliveriesUseCase } from './get-notification-deliveries.use-case.js';
import { GetSearchPreferencesUseCase } from './get-search-preferences.use-case.js';

describe('Notification read use cases', () => {
  const findDeliveriesByUserId =
    vi.fn<NotificationReadRepositoryPort['findDeliveriesByUserId']>();
  const findSearchPreferencesByUserId =
    vi.fn<NotificationReadRepositoryPort['findSearchPreferencesByUserId']>();
  const repository: NotificationReadRepositoryPort = {
    findDeliveriesByUserId,
    findSearchPreferencesByUserId,
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns only the authenticated user deliveries as data', async () => {
    findDeliveriesByUserId.mockResolvedValue([
      NotificationDelivery.reconstitute({
        id: 'delivery-1',
        userId: 'user-1',
        status: 'SENT',
      }),
    ]);

    const result = await new GetNotificationDeliveriesUseCase(
      repository,
    ).execute('user-1');

    expect(result).toEqual({
      data: [{ id: 'delivery-1', userId: 'user-1', status: 'SENT' }],
    });
    expect(findDeliveriesByUserId).toHaveBeenCalledWith('user-1');
  });

  it('derives expired status at read time and returns the expected envelope', async () => {
    findSearchPreferencesByUserId.mockResolvedValue([
      SearchPreference.reconstitute({
        id: 'preference-1',
        status: 'ACTIVE',
        paidExpiresAt: new Date('2026-12-23T00:00:00.000Z'),
      }),
    ]);

    const result = await new GetSearchPreferencesUseCase(
      repository,
    ).execute('user-1', new Date('2026-12-24T00:00:00.000Z'));

    expect(result.data[0]).toMatchObject({
      id: 'preference-1',
      status: 'EXPIRED',
      provinces: [],
      towns: [],
      categories: [],
      notificationWindows: [
        { period: 'MORNING', startTime: '01:00', endTime: '11:59' },
      ],
    });
    expect(findSearchPreferencesByUserId).toHaveBeenCalledWith('user-1');
  });
});
