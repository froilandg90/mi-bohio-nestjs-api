import { beforeEach, describe, expect, it, vi } from 'vitest';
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
import { DeleteUserAccountUseCase } from './delete-user-account.use-case.js';

describe('DeleteUserAccountUseCase', () => {
  const exists = vi.fn<AccountUserPort['exists']>();
  const deleteUser = vi.fn<AccountUserPort['delete']>();
  const getBalance = vi.fn<AccountCreditPort['getBalance']>();
  const deleteCreditAccount = vi.fn<AccountCreditPort['deleteAccount']>();
  const deleteDwellings = vi.fn<AccountDwellingsCleanupPort['deleteForUser']>();
  const deleteNotifications =
    vi.fn<AccountNotificationsCleanupPort['deleteForUser']>();
  const deleteAuthData = vi.fn<AccountAuthDataCleanupPort['deleteForUser']>();
  const deleteContactMessages =
    vi.fn<AccountContactMessagesCleanupPort['deleteForUser']>();
  const users: AccountUserPort = { exists, delete: deleteUser };
  const credits: AccountCreditPort = {
    getBalance,
    deleteAccount: deleteCreditAccount,
  };
  const dwellings: AccountDwellingsCleanupPort = {
    deleteForUser: deleteDwellings,
  };
  const notifications: AccountNotificationsCleanupPort = {
    deleteForUser: deleteNotifications,
  };
  const authData: AccountAuthDataCleanupPort = {
    deleteForUser: deleteAuthData,
  };
  const contactMessages: AccountContactMessagesCleanupPort = {
    deleteForUser: deleteContactMessages,
  };
  let useCase: DeleteUserAccountUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new DeleteUserAccountUseCase(
      users,
      credits,
      dwellings,
      notifications,
      authData,
      contactMessages,
    );
    exists.mockResolvedValue(true);
    getBalance.mockResolvedValue(0);
    deleteDwellings.mockResolvedValue();
    deleteNotifications.mockResolvedValue();
    deleteAuthData.mockResolvedValue();
    deleteContactMessages.mockResolvedValue();
    deleteCreditAccount.mockResolvedValue();
    deleteUser.mockResolvedValue();
  });

  it('refuses deletion when the user has a positive credit balance', async () => {
    getBalance.mockResolvedValue(1);

    await expect(useCase.execute('user-1')).rejects.toThrow(
      UserAccountHasCreditsError,
    );

    expect(deleteDwellings).not.toHaveBeenCalled();
    expect(deleteNotifications).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('does not perform cleanup for a missing account', async () => {
    exists.mockResolvedValue(false);

    await expect(useCase.execute('user-1')).rejects.toThrow(
      AccountUserNotFoundError,
    );

    expect(getBalance).not.toHaveBeenCalled();
    expect(deleteDwellings).not.toHaveBeenCalled();
  });

  it('cleans associated data before deleting credit account and user', async () => {
    const events: string[] = [];
    deleteDwellings.mockImplementation(async () => {
      events.push('dwellings');
    });
    deleteNotifications.mockImplementation(async () => {
      events.push('notifications');
    });
    deleteAuthData.mockImplementation(async () => {
      events.push('auth');
    });
    deleteContactMessages.mockImplementation(async () => {
      events.push('contacts');
    });
    deleteCreditAccount.mockImplementation(async () => {
      events.push('credits');
    });
    deleteUser.mockImplementation(async () => {
      events.push('user');
    });
    getBalance.mockImplementation(async () => {
      events.push('balance');
      return 0;
    });

    await expect(useCase.execute('user-1')).resolves.toEqual({
      message: 'Cuenta eliminada exitosamente',
    });

    expect(events[0]).toBe('balance');
    expect(events[1]).toBe('dwellings');
    expect(events.slice(2, 5)).toEqual(
      expect.arrayContaining(['notifications', 'auth', 'contacts']),
    );
    expect(events.slice(-2)).toEqual(['credits', 'user']);
  });
});
