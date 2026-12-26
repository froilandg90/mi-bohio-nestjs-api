export const ACCOUNT_USER_PORT = Symbol('ACCOUNT_USER_PORT');

export interface AccountUserPort {
  exists(userId: string): Promise<boolean>;
  delete(userId: string): Promise<void>;
}

export const ACCOUNT_CREDIT_PORT = Symbol('ACCOUNT_CREDIT_PORT');

export interface AccountCreditPort {
  getBalance(userId: string): Promise<number>;
  deleteAccount(userId: string): Promise<void>;
}

export const ACCOUNT_DWELLINGS_CLEANUP_PORT = Symbol(
  'ACCOUNT_DWELLINGS_CLEANUP_PORT',
);

export interface AccountDwellingsCleanupPort {
  deleteForUser(userId: string): Promise<void>;
}

export const ACCOUNT_NOTIFICATIONS_CLEANUP_PORT = Symbol(
  'ACCOUNT_NOTIFICATIONS_CLEANUP_PORT',
);

export interface AccountNotificationsCleanupPort {
  deleteForUser(userId: string): Promise<void>;
}

export const ACCOUNT_AUTH_DATA_CLEANUP_PORT = Symbol(
  'ACCOUNT_AUTH_DATA_CLEANUP_PORT',
);

export interface AccountAuthDataCleanupPort {
  deleteForUser(userId: string): Promise<void>;
}

export const ACCOUNT_CONTACT_MESSAGES_CLEANUP_PORT = Symbol(
  'ACCOUNT_CONTACT_MESSAGES_CLEANUP_PORT',
);

export interface AccountContactMessagesCleanupPort {
  deleteForUser(userId: string): Promise<void>;
}
