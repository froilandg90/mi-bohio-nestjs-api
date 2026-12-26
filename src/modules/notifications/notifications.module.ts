import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NOTIFICATION_READ_REPOSITORY_PORT } from './application/ports/out/notification-read-repository.port.js';
import { GetNotificationDeliveriesUseCase } from './application/use-cases/get-notification-deliveries.use-case.js';
import { GetSearchPreferencesUseCase } from './application/use-cases/get-search-preferences.use-case.js';
import { DeleteUserNotificationDataUseCase } from './application/use-cases/delete-user-notification-data.use-case.js';
import { NotificationsController } from './infrastructure/adapters/in/http/notifications.controller.js';
import {
  NotificationDeliveryOrmEntity,
  NotificationDeliverySchema,
} from './infrastructure/adapters/out/persistence/entities/notification-delivery.schema.js';
import {
  SearchPreferenceOrmEntity,
  SearchPreferenceSchema,
} from './infrastructure/adapters/out/persistence/entities/search-preference.schema.js';
import { MongooseNotificationReadRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-notification-read-repository.adapter.js';
import { MongooseNotificationAccountDataCleanupAdapter } from './infrastructure/adapters/out/persistence/mongoose-notification-account-data-cleanup.adapter.js';
import { NOTIFICATION_ACCOUNT_DATA_CLEANUP_PORT } from './application/ports/out/notification-account-data-cleanup.port.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: NotificationDeliveryOrmEntity.name,
        schema: NotificationDeliverySchema,
      },
      {
        name: SearchPreferenceOrmEntity.name,
        schema: SearchPreferenceSchema,
      },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [
    GetNotificationDeliveriesUseCase,
    GetSearchPreferencesUseCase,
    DeleteUserNotificationDataUseCase,
    {
      provide: NOTIFICATION_ACCOUNT_DATA_CLEANUP_PORT,
      useClass: MongooseNotificationAccountDataCleanupAdapter,
    },
    {
      provide: NOTIFICATION_READ_REPOSITORY_PORT,
      useClass: MongooseNotificationReadRepositoryAdapter,
    },
  ],
  exports: [DeleteUserNotificationDataUseCase],
})
export class NotificationsModule {}
