import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import { VerificationToken } from '../../domain/entities/verification-token.entity.js';
import { GetVerificationStatusUseCase } from './get-verification-status.use-case.js';

describe('GetVerificationStatusUseCase', () => {
  const findById = vi.fn<AuthUserIdentityPort['findById']>();
  const findByEmail = vi.fn<AuthUserIdentityPort['findByEmail']>();
  const createUnverified = vi.fn<AuthUserIdentityPort['createUnverified']>();
  const replaceForUser =
    vi.fn<VerificationTokenRepositoryPort['replaceForUser']>();
  const findByUserId =
    vi.fn<VerificationTokenRepositoryPort['findByUserId']>();
  const deleteToken = vi.fn<VerificationTokenRepositoryPort['delete']>();
  const consumeToken = vi.fn<VerificationTokenRepositoryPort['consume']>();
  const users: AuthUserIdentityPort = {
    findByEmail,
    findById,
    verifyEmail: vi.fn(),
    createUnverified,
  };
  const tokens: VerificationTokenRepositoryPort = {
    replaceForUser,
    findByUserId,
    delete: deleteToken,
    consume: consumeToken,
  };
  let useCase: GetVerificationStatusUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new GetVerificationStatusUseCase(users, tokens);
  });

  it('reports the current account and only an unexpired OTP', async () => {
    findById.mockResolvedValue({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      username: '',
      isActive: false,
    });
    findByUserId.mockResolvedValue(
      VerificationToken.create({
        userId: '66f000000000000000000001',
        token: '123456',
        expiresAt: new Date('2026-12-23T12:15:00.000Z'),
      }),
    );

    await expect(
      useCase.execute(
        '66f000000000000000000001',
        new Date('2026-12-23T12:00:00.000Z'),
      ),
    ).resolves.toEqual({
      verified: false,
      otpExpiresAt: new Date('2026-12-23T12:15:00.000Z'),
    });
  });
});
