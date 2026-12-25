import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { NotificationReadRepositoryPort } from '../../../../application/ports/out/notification-read-repository.port.js';
import { NotificationDeliveryOrmEntity } from './entities/notification-delivery.schema.js';
import { SearchPreferenceOrmEntity } from './entities/search-preference.schema.js';
import { NotificationReadPersistenceMapper } from './mappers/notification-read-persistence.mapper.js';

@Injectable()
export class MongooseNotificationReadRepositoryAdapter
  implements NotificationReadRepositoryPort
{
  constructor(
    @InjectModel(NotificationDeliveryOrmEntity.name)
    private readonly deliveries: Model<NotificationDeliveryOrmEntity>,
    @InjectModel(SearchPreferenceOrmEntity.name)
    private readonly searchPreferences: Model<SearchPreferenceOrmEntity>,
  ) {}

  async findDeliveriesByUserId(userId: string) {
    const rows = await this.deliveries
      .find({ userId })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return rows.map((row) =>
      NotificationReadPersistenceMapper.toDelivery(
        row as Record<string, unknown> & { _id: unknown },
      ),
    );
  }

  async findSearchPreferencesByUserId(userId: string) {
    const rows = await this.searchPreferences
      .find({ userId })
      .sort({ createdAt: 1 })
      .lean()
      .exec();
    return rows.map((row) =>
      NotificationReadPersistenceMapper.toSearchPreference(
        row as Record<string, unknown> & { _id: unknown },
      ),
    );
  }
}
