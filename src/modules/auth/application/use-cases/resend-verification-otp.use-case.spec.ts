import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthEmailSenderPort } from '../ports/out/auth-email-sender.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import { AuthUserNotFoundError } from '../../domain/errors/auth.errors.js';
import { ResendVerificationOtpUseCase } from './resend-verification-otp.use-case.js';

describe('ResendVerificationOtpUseCase', () => {
  const findById = vi.fn<AuthUserIdentityPort['findById']>();
  const replaceForUser =
    vi.fn<VerificationTokenRepositoryPort['replaceForUser']>();
  const sendVerification =
    vi.fn<AuthEmailSenderPort['sendVerification']>();
  const now = new Date('2026-12-25T12:00:00.000Z');
  const useCase = new ResendVerificationOtpUseCase(
    { findById } as AuthUserIdentityPort,
    { replaceForUser } as VerificationTokenRepositoryPort,
    { sendVerification } as AuthEmailSenderPort,
  );
  const userId = '66f000000000000000000001';

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('replaces the OTP with a new 15-minute code and sends it to the user', async () => {
    findById.mockResolvedValue({
      id: userId,
      email: 'person@example.com',
      username: 'Person',
      isActive: false,
    });
    replaceForUser.mockResolvedValue();
    sendVerification.mockResolvedValue();

    await expect(useCase.execute(userId, now)).resolves.toMatchObject({
      message: 'Código de verificación reenviado',
      expiresAt: new Date(now.getTime() + 15 * 60_000),
    });

    const [storedUserId, token] = replaceForUser.mock.calls[0]!;
    expect(storedUserId).toBe(userId);
    expect(token.token).toMatch(/^\d{6}$/);
    expect(token.expiresAt).toEqual(new Date(now.getTime() + 15 * 60_000));
    expect(sendVerification).toHaveBeenCalledWith({
      userId,
      email: 'person@example.com',
      otp: token.token,
    });
  });

  it('returns not found without issuing or sending a code for a missing user', async () => {
    findById.mockResolvedValue(null);

    await expect(useCase.execute(userId, now)).rejects.toBeInstanceOf(
      AuthUserNotFoundError,
    );
    expect(replaceForUser).not.toHaveBeenCalled();
    expect(sendVerification).not.toHaveBeenCalled();
  });
});
