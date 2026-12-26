import { Inject, Injectable } from '@nestjs/common';
import { NOTIFICATION_ACCOUNT_DATA_CLEANUP_PORT } from '../ports/out/notification-account-data-cleanup.port.js';
import type { NotificationAccountDataCleanupPort } from '../ports/out/notification-account-data-cleanup.port.js';

@Injectable()
export class DeleteUserNotificationDataUseCase {
  constructor(
    @Inject(NOTIFICATION_ACCOUNT_DATA_CLEANUP_PORT)
    private readonly accountData: NotificationAccountDataCleanupPort,
  ) {}

  execute(userId: string): Promise<void> {
    return this.accountData.deleteForUser(userId);
  }
}
