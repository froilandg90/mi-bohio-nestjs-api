export const AUTH_ACCOUNT_DATA_CLEANUP_PORT = Symbol(
  'AUTH_ACCOUNT_DATA_CLEANUP_PORT',
);

export interface AuthAccountDataCleanupPort {
  deleteTokensForUser(userId: string): Promise<void>;
}
