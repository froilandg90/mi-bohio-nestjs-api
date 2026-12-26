import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import type { PasswordHasherPort } from '../ports/out/password-hasher.port.js';
import type { PasswordResetTokenRepositoryPort } from '../ports/out/password-reset-token-repository.port.js';
import { PasswordResetToken } from '../../domain/entities/password-reset-token.entity.js';
import {
  CurrentPasswordIncorrectError,
  CurrentPasswordRequiredError,
  PasswordResetTokenExpiredError,
  PasswordResetTokenNotFoundError,
} from '../../domain/errors/auth.errors.js';
import { ChangePasswordUseCase } from './change-password.use-case.js';

describe('ChangePasswordUseCase', () => {
  const findById = vi.fn<AuthUserIdentityPort['findById']>();
  const verify = vi.fn<PasswordHasherPort['verify']>();
  const hash = vi.fn<PasswordHasherPort['hash']>();
  const consumeForUser =
    vi.fn<PasswordResetTokenRepositoryPort['consumeForUser']>();
  const deleteForUser =
    vi.fn<PasswordResetTokenRepositoryPort['deleteForUser']>();
  const updatePassword = { execute: vi.fn() };
  const now = new Date('2026-12-25T12:00:00.000Z');
  const useCase = new ChangePasswordUseCase(
    { findById } as AuthUserIdentityPort,
    { verify, hash } as PasswordHasherPort,
    { consumeForUser, deleteForUser } as PasswordResetTokenRepositoryPort,
    updatePassword as never,
  );
  const input = {
    userId: '66f000000000000000000001',
    token: 'aa'.repeat(32),
    newPassword: 'new-password',
  };

  beforeEach(() => {
    vi.resetAllMocks();
    updatePassword.execute.mockReset();
  });

  it('changes the password with a one-time recovery token', async () => {
    findById.mockResolvedValue({
      id: input.userId,
      email: 'user@example.com',
      username: 'User',
    });
    consumeForUser.mockResolvedValue(
      PasswordResetToken.create({
        userId: input.userId,
        token: input.token,
        expiresAt: new Date(now.getTime() + 60_000),
      }),
    );
    hash.mockResolvedValue('new-hash');
    updatePassword.execute.mockResolvedValue(undefined);
    deleteForUser.mockResolvedValue();

    await expect(useCase.execute(input, undefined, now)).resolves.toEqual({
      message: 'Contraseña actualizada exitosamente',
    });
    expect(consumeForUser).toHaveBeenCalledWith(input.userId, input.token);
    expect(updatePassword.execute).toHaveBeenCalledWith({
      userId: input.userId,
      passwordHash: 'new-hash',
    });
    expect(deleteForUser).toHaveBeenCalledWith(input.userId);
  });

  it('consumes expired tokens and reports the legacy expiration error', async () => {
    findById.mockResolvedValue({
      id: input.userId,
      email: 'user@example.com',
      username: 'User',
    });
    consumeForUser.mockResolvedValue(
      PasswordResetToken.create({
        userId: input.userId,
        token: input.token,
        expiresAt: now,
      }),
    );

    await expect(useCase.execute(input, undefined, now)).rejects.toBeInstanceOf(
      PasswordResetTokenExpiredError,
    );
    expect(updatePassword.execute).not.toHaveBeenCalled();
  });

  it('rejects an unknown or already-consumed recovery token', async () => {
    findById.mockResolvedValue({
      id: input.userId,
      email: 'user@example.com',
      username: 'User',
    });
    consumeForUser.mockResolvedValue(null);

    await expect(useCase.execute(input, undefined, now)).rejects.toBeInstanceOf(
      PasswordResetTokenNotFoundError,
    );
  });

  it('requires and verifies the current password for authenticated changes', async () => {
    findById.mockResolvedValue({
      id: input.userId,
      email: 'user@example.com',
      username: 'User',
      passwordHash: 'old-hash',
    });
    hash.mockResolvedValue('new-hash');
    verify.mockResolvedValue(true);
    updatePassword.execute.mockResolvedValue(undefined);
    deleteForUser.mockResolvedValue();

    await expect(
      useCase.execute(
        { newPassword: input.newPassword },
        { id: input.userId },
        now,
      ),
    ).rejects.toBeInstanceOf(CurrentPasswordRequiredError);

    await expect(
      useCase.execute(
        { currentPassword: 'old-password', newPassword: input.newPassword },
        { id: input.userId },
        now,
      ),
    ).resolves.toEqual({
      message: 'Contraseña actualizada exitosamente',
    });
    expect(verify).toHaveBeenCalledWith('old-password', 'old-hash');
    expect(consumeForUser).not.toHaveBeenCalled();
  });

  it('rejects an incorrect current password', async () => {
    findById.mockResolvedValue({
      id: input.userId,
      email: 'user@example.com',
      username: 'User',
      passwordHash: 'old-hash',
    });
    verify.mockResolvedValue(false);

    await expect(
      useCase.execute(
        { currentPassword: 'wrong-password', newPassword: input.newPassword },
        { id: input.userId },
        now,
      ),
    ).rejects.toBeInstanceOf(CurrentPasswordIncorrectError);
    expect(updatePassword.execute).not.toHaveBeenCalled();
  });
});
