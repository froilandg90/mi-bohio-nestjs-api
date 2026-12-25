import type { NotificationDelivery } from '../../../domain/entities/notification-delivery.entity.js';
import type { SearchPreference } from '../../../domain/entities/search-preference.entity.js';

export const NOTIFICATION_READ_REPOSITORY_PORT = Symbol(
  'NOTIFICATION_READ_REPOSITORY_PORT',
);

export interface NotificationReadRepositoryPort {
  findDeliveriesByUserId(userId: string): Promise<NotificationDelivery[]>;
  findSearchPreferencesByUserId(userId: string): Promise<SearchPreference[]>;
}
