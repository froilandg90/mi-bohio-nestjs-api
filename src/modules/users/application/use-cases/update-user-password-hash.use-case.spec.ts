import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { UpdateUserPasswordHashUseCase } from './update-user-password-hash.use-case.js';

describe('UpdateUserPasswordHashUseCase', () => {
  const findById = vi.fn<UserRepositoryPort['findById']>();
  const savePassword = vi.fn<UserRepositoryPort['savePassword']>();
  const save = vi.fn<UserRepositoryPort['save']>();
  const repository = {
    findById,
    savePassword,
    save,
  } as UserRepositoryPort;
  const useCase = new UpdateUserPasswordHashUseCase(repository);
  const user = User.reconstitute({
    id: '66f000000000000000000001',
    email: 'person@example.com',
    passwordHash: 'old-hash',
    fcmTokens: [],
    subscription: {
      plan: 'FREE',
      status: 'ACTIVE',
      ads: [],
    },
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('updates only the password through the dedicated repository operation', async () => {
    findById.mockResolvedValue(user);
    savePassword.mockResolvedValue(true);

    await expect(
      useCase.execute({ userId: user.id!, passwordHash: 'new-hash' }),
    ).resolves.toBeUndefined();

    expect(user.passwordHash).toBe('new-hash');
    expect(savePassword).toHaveBeenCalledWith(user);
    expect(save).not.toHaveBeenCalled();
  });

  it('throws when the user does not exist', async () => {
    findById.mockResolvedValue(null);

    await expect(
      useCase.execute({ userId: user.id!, passwordHash: 'new-hash' }),
    ).rejects.toBeInstanceOf(UserNotFoundError);
    expect(savePassword).not.toHaveBeenCalled();
  });
});
