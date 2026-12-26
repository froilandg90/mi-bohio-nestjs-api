import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { NotificationAccountDataCleanupPort } from '../../../../application/ports/out/notification-account-data-cleanup.port.js';
import { NotificationDeliveryOrmEntity } from './entities/notification-delivery.schema.js';
import { SearchPreferenceOrmEntity } from './entities/search-preference.schema.js';

@Injectable()
export class MongooseNotificationAccountDataCleanupAdapter
  implements NotificationAccountDataCleanupPort
{
  constructor(
    @InjectModel(NotificationDeliveryOrmEntity.name)
    private readonly deliveries: Model<NotificationDeliveryOrmEntity>,
    @InjectModel(SearchPreferenceOrmEntity.name)
    private readonly searchPreferences: Model<SearchPreferenceOrmEntity>,
  ) {}

  async deleteForUser(userId: string): Promise<void> {
    await Promise.all([
      this.deliveries.deleteMany({ userId }).exec(),
      this.searchPreferences.deleteMany({ userId }).exec(),
    ]);
  }
}
