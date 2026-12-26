import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthEmailSenderPort } from '../ports/out/auth-email-sender.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import type { PasswordResetTokenRepositoryPort } from '../ports/out/password-reset-token-repository.port.js';
import { AuthEmailNotFoundError } from '../../domain/errors/auth.errors.js';
import { ResetPasswordUseCase } from './reset-password.use-case.js';

describe('ResetPasswordUseCase', () => {
  const findByEmail = vi.fn<AuthUserIdentityPort['findByEmail']>();
  const replaceForUser =
    vi.fn<PasswordResetTokenRepositoryPort['replaceForUser']>();
  const sendPasswordReset =
    vi.fn<AuthEmailSenderPort['sendPasswordReset']>();
  const now = new Date('2026-12-25T12:00:00.000Z');
  const useCase = new ResetPasswordUseCase(
    { findByEmail } as AuthUserIdentityPort,
    { replaceForUser } as PasswordResetTokenRepositoryPort,
    { sendPasswordReset } as AuthEmailSenderPort,
  );

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('replaces prior tokens, creates a secure one-hour token, and emails it', async () => {
    findByEmail.mockResolvedValue({
      id: '66f000000000000000000001',
      email: 'user@example.com',
      username: 'User',
    });
    replaceForUser.mockResolvedValue();
    sendPasswordReset.mockResolvedValue();

    await expect(useCase.execute(' USER@example.com ', now)).resolves.toEqual({
      message: 'Correo de recuperación enviado',
    });

    const [userId, token] = replaceForUser.mock.calls[0]!;
    expect(userId).toBe('66f000000000000000000001');
    expect(token.token).toMatch(/^[a-f\d]{64}$/i);
    expect(token.expiresAt).toEqual(new Date(now.getTime() + 60 * 60_000));
    expect(sendPasswordReset).toHaveBeenCalledWith({
      userId,
      email: 'user@example.com',
      token: token.token,
    });
  });

  it('returns the legacy not-found error for an unknown email', async () => {
    findByEmail.mockResolvedValue(null);

    await expect(useCase.execute('missing@example.com', now)).rejects.toBeInstanceOf(
      AuthEmailNotFoundError,
    );
    expect(replaceForUser).not.toHaveBeenCalled();
    expect(sendPasswordReset).not.toHaveBeenCalled();
  });
});
