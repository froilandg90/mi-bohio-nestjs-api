import { Inject, Injectable } from '@nestjs/common';
import { AUTH_USER_IDENTITY_PORT } from '../ports/out/auth-user-identity.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import { VERIFICATION_TOKEN_REPOSITORY_PORT } from '../ports/out/verification-token-repository.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import { AuthUserNotFoundError } from '../../domain/errors/auth.errors.js';

@Injectable()
export class GetVerificationStatusUseCase {
  constructor(
    @Inject(AUTH_USER_IDENTITY_PORT)
    private readonly userIdentity: AuthUserIdentityPort,
    @Inject(VERIFICATION_TOKEN_REPOSITORY_PORT)
    private readonly verificationTokens: VerificationTokenRepositoryPort,
  ) {}

  async execute(
    userId: string,
    now = new Date(),
  ): Promise<{ verified: boolean; otpExpiresAt: Date | null }> {
    const user = await this.userIdentity.findById(userId);
    if (!user) {
      throw new AuthUserNotFoundError();
    }

    const token = await this.verificationTokens.findByUserId(userId);
    return {
      verified: user.isActive === true,
      otpExpiresAt: token && !token.isExpired(now) ? token.expiresAt : null,
    };
  }
}
