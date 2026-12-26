import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import type { TokenServicePort } from '../ports/out/token-service.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import { VerificationToken } from '../../domain/entities/verification-token.entity.js';
import {
  VerificationCodeExpiredError,
  VerificationCodeIncorrectError,
  VerificationCodeNotFoundError,
} from '../../domain/errors/auth.errors.js';
import { ValidateVerificationOtpUseCase } from './validate-verification-otp.use-case.js';

describe('ValidateVerificationOtpUseCase', () => {
  const verifyEmail = vi.fn<AuthUserIdentityPort['verifyEmail']>();
  const findByUserId =
    vi.fn<VerificationTokenRepositoryPort['findByUserId']>();
  const deleteToken = vi.fn<VerificationTokenRepositoryPort['delete']>();
  const consumeToken = vi.fn<VerificationTokenRepositoryPort['consume']>();
  const signToken = vi.fn<TokenServicePort['sign']>();
  const userIdentity = { verifyEmail } as AuthUserIdentityPort;
  const tokenRepository = {
    findByUserId,
    delete: deleteToken,
    consume: consumeToken,
  } as VerificationTokenRepositoryPort;
  const tokenService = { sign: signToken } as TokenServicePort;
  const useCase = new ValidateVerificationOtpUseCase(
    userIdentity,
    tokenRepository,
    tokenService,
  );
  const userId = '66f000000000000000000001';
  const now = new Date('2026-12-25T12:00:00.000Z');
  const otp = '012345';

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('consumes the valid OTP, verifies the user, and returns a verified JWT', async () => {
    findByUserId.mockResolvedValue(
      VerificationToken.create({
        userId,
        token: otp,
        expiresAt: new Date(now.getTime() + 60_000),
      }),
    );
    consumeToken.mockResolvedValue(true);
    verifyEmail.mockResolvedValue({
      id: userId,
      email: 'person@example.com',
      username: 'Person',
      isActive: true,
    });
    signToken.mockResolvedValue('verified-jwt');

    await expect(
      useCase.execute({ userId, otp }, now),
    ).resolves.toEqual({
      message: 'Cuenta verificada exitosamente',
      id: userId,
      access_token: 'verified-jwt',
      verified: true,
    });
    expect(consumeToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId, token: otp }),
    );
    expect(verifyEmail).toHaveBeenCalledWith(userId);
    expect(signToken).toHaveBeenCalledWith({
      id: userId,
      username: 'Person',
      email: 'person@example.com',
      verified: true,
    });
  });

  it('deletes an expired OTP before returning the expiration error', async () => {
    const token = VerificationToken.create({
      userId,
      token: otp,
      expiresAt: now,
    });
    findByUserId.mockResolvedValue(token);
    deleteToken.mockResolvedValue();

    await expect(
      useCase.execute({ userId, otp }, now),
    ).rejects.toBeInstanceOf(VerificationCodeExpiredError);
    expect(deleteToken).toHaveBeenCalledWith(token);
    expect(consumeToken).not.toHaveBeenCalled();
    expect(verifyEmail).not.toHaveBeenCalled();
  });

  it('rejects a wrong OTP without consuming the stored code', async () => {
    findByUserId.mockResolvedValue(
      VerificationToken.create({
        userId,
        token: otp,
        expiresAt: new Date(now.getTime() + 60_000),
      }),
    );

    await expect(
      useCase.execute({ userId, otp: '999999' }, now),
    ).rejects.toBeInstanceOf(VerificationCodeIncorrectError);
    expect(consumeToken).not.toHaveBeenCalled();
    expect(verifyEmail).not.toHaveBeenCalled();
  });

  it('returns not found when the user has no pending OTP', async () => {
    findByUserId.mockResolvedValue(null);

    await expect(
      useCase.execute({ userId, otp }, now),
    ).rejects.toBeInstanceOf(VerificationCodeNotFoundError);
  });

  it('does not verify a user when another request consumed the OTP first', async () => {
    findByUserId.mockResolvedValue(
      VerificationToken.create({
        userId,
        token: otp,
        expiresAt: new Date(now.getTime() + 60_000),
      }),
    );
    consumeToken.mockResolvedValue(false);

    await expect(
      useCase.execute({ userId, otp }, now),
    ).rejects.toBeInstanceOf(VerificationCodeNotFoundError);
    expect(verifyEmail).not.toHaveBeenCalled();
  });
});
