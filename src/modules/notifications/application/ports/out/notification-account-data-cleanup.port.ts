export const NOTIFICATION_ACCOUNT_DATA_CLEANUP_PORT = Symbol(
  'NOTIFICATION_ACCOUNT_DATA_CLEANUP_PORT',
);

export interface NotificationAccountDataCleanupPort {
  deleteForUser(userId: string): Promise<void>;
}
