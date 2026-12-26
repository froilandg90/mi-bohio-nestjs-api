import { Inject, Injectable } from '@nestjs/common';
import {
  ACCOUNT_AUTH_DATA_CLEANUP_PORT,
  ACCOUNT_CONTACT_MESSAGES_CLEANUP_PORT,
  ACCOUNT_CREDIT_PORT,
  ACCOUNT_DWELLINGS_CLEANUP_PORT,
  ACCOUNT_NOTIFICATIONS_CLEANUP_PORT,
  ACCOUNT_USER_PORT,
} from '../ports/out/account-deletion.port.js';
import type {
  AccountAuthDataCleanupPort,
  AccountContactMessagesCleanupPort,
  AccountCreditPort,
  AccountDwellingsCleanupPort,
  AccountNotificationsCleanupPort,
  AccountUserPort,
} from '../ports/out/account-deletion.port.js';
import {
  AccountUserNotFoundError,
  UserAccountHasCreditsError,
} from '../../domain/errors/user-account.errors.js';

export interface DeleteUserAccountOutput {
  message: 'Cuenta eliminada exitosamente';
}

@Injectable()
export class DeleteUserAccountUseCase {
  constructor(
    @Inject(ACCOUNT_USER_PORT)
    private readonly users: AccountUserPort,
    @Inject(ACCOUNT_CREDIT_PORT)
    private readonly credits: AccountCreditPort,
    @Inject(ACCOUNT_DWELLINGS_CLEANUP_PORT)
    private readonly dwellings: AccountDwellingsCleanupPort,
    @Inject(ACCOUNT_NOTIFICATIONS_CLEANUP_PORT)
    private readonly notifications: AccountNotificationsCleanupPort,
    @Inject(ACCOUNT_AUTH_DATA_CLEANUP_PORT)
    private readonly authData: AccountAuthDataCleanupPort,
    @Inject(ACCOUNT_CONTACT_MESSAGES_CLEANUP_PORT)
    private readonly contactMessages: AccountContactMessagesCleanupPort,
  ) {}

  async execute(userId: string): Promise<DeleteUserAccountOutput> {
    if (!(await this.users.exists(userId))) {
      throw new AccountUserNotFoundError();
    }

    if ((await this.credits.getBalance(userId)) > 0) {
      throw new UserAccountHasCreditsError();
    }

    await this.dwellings.deleteForUser(userId);
    await Promise.all([
      this.notifications.deleteForUser(userId),
      this.authData.deleteForUser(userId),
      this.contactMessages.deleteForUser(userId),
    ]);
    await this.credits.deleteAccount(userId);
    await this.users.delete(userId);

    return { message: 'Cuenta eliminada exitosamente' };
  }
}
