import { timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { AUTH_USER_IDENTITY_PORT } from '../ports/out/auth-user-identity.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import { TOKEN_SERVICE_PORT } from '../ports/out/token-service.port.js';
import type { TokenServicePort } from '../ports/out/token-service.port.js';
import { VERIFICATION_TOKEN_REPOSITORY_PORT } from '../ports/out/verification-token-repository.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import {
  VerificationCodeExpiredError,
  VerificationCodeIncorrectError,
  VerificationCodeNotFoundError,
} from '../../domain/errors/auth.errors.js';

@Injectable()
export class ValidateVerificationOtpUseCase {
  constructor(
    @Inject(AUTH_USER_IDENTITY_PORT)
    private readonly userIdentity: AuthUserIdentityPort,
    @Inject(VERIFICATION_TOKEN_REPOSITORY_PORT)
    private readonly verificationTokens: VerificationTokenRepositoryPort,
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
  ) {}

  async execute(
    input: { userId: string; otp: string },
    now = new Date(),
  ): Promise<{
    message: string;
    id: string;
    access_token: string;
    verified: true;
  }> {
    const token = await this.verificationTokens.findByUserId(input.userId);
    if (!token) {
      throw new VerificationCodeNotFoundError();
    }
    if (token.isExpired(now)) {
      await this.verificationTokens.delete(token);
      throw new VerificationCodeExpiredError();
    }
    if (!matchesTimingSafely(token.token, input.otp)) {
      throw new VerificationCodeIncorrectError();
    }
    if (!(await this.verificationTokens.consume(token))) {
      throw new VerificationCodeNotFoundError();
    }

    const user = await this.userIdentity.verifyEmail(input.userId);
    const accessToken = await this.tokenService.sign({
      id: user.id,
      username: user.username,
      email: user.email,
      verified: true,
    });

    return {
      message: 'Cuenta verificada exitosamente',
      id: user.id,
      access_token: accessToken,
      verified: true,
    };
  }
}

function matchesTimingSafely(expected: string, received: string): boolean {
  const expectedBytes = new TextEncoder().encode(expected);
  const receivedBytes = new TextEncoder().encode(received);
  return (
    expectedBytes.byteLength === receivedBytes.byteLength &&
    timingSafeEqual(expectedBytes, receivedBytes)
  );
}
