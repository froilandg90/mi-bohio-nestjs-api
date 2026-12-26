import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreditAccountRepositoryPort } from '../ports/out/credit-account-repository.port.js';
import { DeleteUserCreditAccountUseCase } from './delete-user-credit-account.use-case.js';
import { GetUserCreditBalanceUseCase } from './get-user-credit-balance.use-case.js';

describe('Credit account use cases', () => {
  const findByUserId = vi.fn<CreditAccountRepositoryPort['findByUserId']>();
  const deleteByUserId = vi.fn<CreditAccountRepositoryPort['deleteByUserId']>();
  const repository: CreditAccountRepositoryPort = {
    findByUserId,
    deleteByUserId,
  };
  let getBalance: GetUserCreditBalanceUseCase;
  let deleteAccount: DeleteUserCreditAccountUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    getBalance = new GetUserCreditBalanceUseCase(repository);
    deleteAccount = new DeleteUserCreditAccountUseCase(repository);
  });

  it('returns zero for an account that does not exist', async () => {
    findByUserId.mockResolvedValue(null);
    await expect(getBalance.execute('user-1')).resolves.toBe(0);
  });

  it('returns and deletes the account through its repository port', async () => {
    findByUserId.mockResolvedValue({ userId: 'user-1', balanceCredits: 3 });
    deleteByUserId.mockResolvedValue();

    await expect(getBalance.execute('user-1')).resolves.toBe(3);
    await deleteAccount.execute('user-1');
    expect(deleteByUserId).toHaveBeenCalledWith('user-1');
  });
});
