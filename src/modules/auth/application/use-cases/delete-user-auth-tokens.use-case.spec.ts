import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthAccountDataCleanupPort } from '../ports/out/auth-account-data-cleanup.port.js';
import { DeleteUserAuthTokensUseCase } from './delete-user-auth-tokens.use-case.js';

describe('DeleteUserAuthTokensUseCase', () => {
  const deleteTokensForUser =
    vi.fn<AuthAccountDataCleanupPort['deleteTokensForUser']>();
  const accountData: AuthAccountDataCleanupPort = { deleteTokensForUser };
  let useCase: DeleteUserAuthTokensUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new DeleteUserAuthTokensUseCase(accountData);
  });

  it('delegates verification and password-reset token cleanup', async () => {
    deleteTokensForUser.mockResolvedValue();

    await useCase.execute('66f000000000000000000001');

    expect(deleteTokensForUser).toHaveBeenCalledWith(
      '66f000000000000000000001',
    );
  });
});
