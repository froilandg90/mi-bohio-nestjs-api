import { Injectable } from '@nestjs/common';
import { DeleteUserNotificationDataUseCase } from '../../../../../notifications/application/use-cases/delete-user-notification-data.use-case.js';
import type { AccountNotificationsCleanupPort } from '../../../../application/ports/out/account-deletion.port.js';

@Injectable()
export class NotificationsAccountAclAdapter
  implements AccountNotificationsCleanupPort
{
  constructor(
    private readonly deleteUserNotificationData: DeleteUserNotificationDataUseCase,
  ) {}

  deleteForUser(userId: string): Promise<void> {
    return this.deleteUserNotificationData.execute(userId);
  }
}
