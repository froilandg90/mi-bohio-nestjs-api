import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { DeleteUserRecordUseCase } from './delete-user-record.use-case.js';

describe('DeleteUserRecordUseCase', () => {
  const deleteById = vi.fn<UserRepositoryPort['deleteById']>();
  const repository = { deleteById } as UserRepositoryPort;
  let useCase: DeleteUserRecordUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new DeleteUserRecordUseCase(repository);
  });

  it('deletes the user and reports a missing record', async () => {
    deleteById.mockResolvedValue(true);
    await expect(useCase.execute('66f000000000000000000001')).resolves.toBeUndefined();
    expect(deleteById).toHaveBeenCalledWith('66f000000000000000000001');

    deleteById.mockResolvedValue(false);
    await expect(
      useCase.execute('66f000000000000000000001'),
    ).rejects.toThrow(UserNotFoundError);
  });
});
