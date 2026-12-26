import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { VerifyUserEmailUseCase } from './verify-user-email.use-case.js';

describe('VerifyUserEmailUseCase', () => {
  const findById = vi.fn<UserRepositoryPort['findById']>();
  const markEmailVerified = vi.fn<UserRepositoryPort['verifyEmail']>();
  const userRepository = {
    findById,
    verifyEmail: markEmailVerified,
  } as UserRepositoryPort;
  const useCase = new VerifyUserEmailUseCase(userRepository);
  const user = User.createUnverified({
    id: '66f000000000000000000001',
    email: 'person@example.com',
    passwordHash: 'hash',
    now: new Date('2026-12-25T12:00:00.000Z'),
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('marks the account active using a targeted repository update', async () => {
    findById.mockResolvedValue(user);
    markEmailVerified.mockResolvedValue(true);

    await expect(useCase.execute(user.id!)).resolves.toBe(user);
    expect(user.isActive).toBe(true);
    expect(markEmailVerified).toHaveBeenCalledWith(user.id);
  });

  it('throws not found when the user does not exist', async () => {
    findById.mockResolvedValue(null);

    await expect(
      useCase.execute('66f000000000000000000001'),
    ).rejects.toBeInstanceOf(UserNotFoundError);
    expect(markEmailVerified).not.toHaveBeenCalled();
  });

  it('throws not found if the user was deleted before the targeted update', async () => {
    findById.mockResolvedValue(user);
    markEmailVerified.mockResolvedValue(false);

    await expect(
      useCase.execute('66f000000000000000000001'),
    ).rejects.toBeInstanceOf(UserNotFoundError);
  });
});
