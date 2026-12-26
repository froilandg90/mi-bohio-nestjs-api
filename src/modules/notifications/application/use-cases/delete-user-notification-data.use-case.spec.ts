import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationAccountDataCleanupPort } from '../ports/out/notification-account-data-cleanup.port.js';
import { DeleteUserNotificationDataUseCase } from './delete-user-notification-data.use-case.js';

describe('DeleteUserNotificationDataUseCase', () => {
  const deleteForUser = vi.fn<NotificationAccountDataCleanupPort['deleteForUser']>();
  const accountData: NotificationAccountDataCleanupPort = { deleteForUser };
  let useCase: DeleteUserNotificationDataUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new DeleteUserNotificationDataUseCase(accountData);
  });

  it('delegates notification and search-preference cleanup', async () => {
    deleteForUser.mockResolvedValue();

    await useCase.execute('user-1');

    expect(deleteForUser).toHaveBeenCalledWith('user-1');
  });
});
