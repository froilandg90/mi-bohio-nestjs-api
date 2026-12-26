import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import type { PasswordHasherPort } from '../ports/out/password-hasher.port.js';
import type { TokenServicePort } from '../ports/out/token-service.port.js';
import {
  AuthUserNotFoundError,
  InvalidCredentialsError,
} from '../../domain/errors/auth.errors.js';
import { LoginUserUseCase } from './login-user.use-case.js';

describe('LoginUserUseCase', () => {
  const findByEmail = vi.fn<AuthUserIdentityPort['findByEmail']>();
  const hashPassword = vi.fn<PasswordHasherPort['hash']>();
  const verifyPassword = vi.fn<PasswordHasherPort['verify']>();
  const dummyVerify = vi.fn<PasswordHasherPort['dummyVerify']>();
  const signToken = vi.fn<TokenServicePort['sign']>();
  const verifyToken = vi.fn<TokenServicePort['verify']>();
  const users: AuthUserIdentityPort = {
    findByEmail,
    findById: vi.fn(),
    verifyEmail: vi.fn(),
    createUnverified: vi.fn(),
  };
  const passwords: PasswordHasherPort = {
    hash: hashPassword,
    verify: verifyPassword,
    dummyVerify,
  };
  const tokens: TokenServicePort = {
    sign: signToken,
    verify: verifyToken,
  };
  let useCase: LoginUserUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new LoginUserUseCase(users, passwords, tokens);
  });

  it('runs a dummy bcrypt comparison before rejecting an unknown email', async () => {
    findByEmail.mockResolvedValue(null);

    await expect(
      useCase.execute({ email: 'none@example.com', password: 'secret' }),
    ).rejects.toBeInstanceOf(AuthUserNotFoundError);
    expect(dummyVerify).toHaveBeenCalledWith('secret');
  });

  it('rejects an incorrect password', async () => {
    findByEmail.mockResolvedValue({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      username: 'Person',
      passwordHash: 'stored-hash',
      isActive: true,
    });
    verifyPassword.mockResolvedValue(false);

    await expect(
      useCase.execute({ email: 'person@example.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it('returns a compatible login response and signs verified state', async () => {
    findByEmail.mockResolvedValue({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      username: 'Person',
      passwordHash: 'stored-hash',
      isActive: false,
    });
    verifyPassword.mockResolvedValue(true);
    signToken.mockResolvedValue('signed-jwt');

    await expect(
      useCase.execute({ email: 'person@example.com', password: 'secret' }),
    ).resolves.toEqual({
      access_token: 'signed-jwt',
      id: '66f000000000000000000001',
      user_name: 'Person',
      verified: false,
    });
    expect(signToken).toHaveBeenCalledWith({
      id: '66f000000000000000000001',
      username: 'Person',
      email: 'person@example.com',
      verified: false,
    });
  });
});
