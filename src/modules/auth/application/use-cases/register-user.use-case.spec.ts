import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthEmailSenderPort } from '../ports/out/auth-email-sender.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import type { PasswordHasherPort } from '../ports/out/password-hasher.port.js';
import type { TokenServicePort } from '../ports/out/token-service.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import { EmailAlreadyInUseError } from '../../domain/errors/auth.errors.js';
import { RegisterUserUseCase } from './register-user.use-case.js';

describe('RegisterUserUseCase', () => {
  const findByEmail = vi.fn<AuthUserIdentityPort['findByEmail']>();
  const createUser = vi.fn<AuthUserIdentityPort['createUnverified']>();
  const hashPassword = vi.fn<PasswordHasherPort['hash']>();
  const verifyPassword = vi.fn<PasswordHasherPort['verify']>();
  const dummyVerify = vi.fn<PasswordHasherPort['dummyVerify']>();
  const replaceForUser =
    vi.fn<VerificationTokenRepositoryPort['replaceForUser']>();
  const findTokenByUserId =
    vi.fn<VerificationTokenRepositoryPort['findByUserId']>();
  const sendVerification =
    vi.fn<AuthEmailSenderPort['sendVerification']>();
  const sendPasswordReset =
    vi.fn<AuthEmailSenderPort['sendPasswordReset']>();
  const signToken = vi.fn<TokenServicePort['sign']>();
  const verifyToken = vi.fn<TokenServicePort['verify']>();
  const users: AuthUserIdentityPort = {
    findByEmail,
    findById: vi.fn(),
    verifyEmail: vi.fn(),
    createUnverified: createUser,
  };
  const passwords: PasswordHasherPort = {
    hash: hashPassword,
    verify: verifyPassword,
    dummyVerify,
  };
  const verificationTokens: VerificationTokenRepositoryPort = {
    replaceForUser,
    findByUserId: findTokenByUserId,
    delete: vi.fn(),
    consume: vi.fn(),
  };
  const emails: AuthEmailSenderPort = { sendVerification, sendPasswordReset };
  const tokens: TokenServicePort = {
    sign: signToken,
    verify: verifyToken,
  };
  let useCase: RegisterUserUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new RegisterUserUseCase(
      users,
      passwords,
      verificationTokens,
      emails,
      tokens,
    );
  });

  it('normalizes email without modifying the password and creates a 15-minute OTP', async () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    findByEmail.mockResolvedValue(null);
    hashPassword.mockResolvedValue('bcrypt-hash');
    createUser.mockResolvedValue({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      username: '',
    });
    signToken.mockResolvedValue('jwt');

    const result = await useCase.execute(
      { email: ' Person@Example.com ', password: ' pass ' },
      now,
    );

    expect(createUser).toHaveBeenCalledWith({
      email: 'person@example.com',
      passwordHash: 'bcrypt-hash',
      now,
    });
    expect(hashPassword).toHaveBeenCalledWith(' pass ');
    expect(replaceForUser).toHaveBeenCalledWith(
      '66f000000000000000000001',
      expect.objectContaining({
        userId: '66f000000000000000000001',
        token: expect.stringMatching(/^\d{6}$/),
        expiresAt: new Date('2026-12-23T12:15:00.000Z'),
      }),
    );
    expect(sendVerification).toHaveBeenCalledWith({
      userId: '66f000000000000000000001',
      email: 'person@example.com',
      otp: expect.stringMatching(/^\d{6}$/),
    });
    expect(result.verified).toBe(false);
  });

  it('rejects case-insensitive duplicate email before hashing', async () => {
    findByEmail.mockResolvedValue({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      username: '',
    });

    await expect(
      useCase.execute({ email: 'Person@Example.com', password: 'secret' }),
    ).rejects.toBeInstanceOf(EmailAlreadyInUseError);
    expect(hashPassword).not.toHaveBeenCalled();
  });
});
