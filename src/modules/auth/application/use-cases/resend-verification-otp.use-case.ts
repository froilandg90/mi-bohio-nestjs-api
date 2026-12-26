import { randomInt } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { AUTH_EMAIL_SENDER_PORT } from '../ports/out/auth-email-sender.port.js';
import type { AuthEmailSenderPort } from '../ports/out/auth-email-sender.port.js';
import { AUTH_USER_IDENTITY_PORT } from '../ports/out/auth-user-identity.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import { VERIFICATION_TOKEN_REPOSITORY_PORT } from '../ports/out/verification-token-repository.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import { VerificationToken } from '../../domain/entities/verification-token.entity.js';
import { AuthUserNotFoundError } from '../../domain/errors/auth.errors.js';

const VERIFICATION_OTP_TTL_MS = 15 * 60_000;

@Injectable()
export class ResendVerificationOtpUseCase {
  constructor(
    @Inject(AUTH_USER_IDENTITY_PORT)
    private readonly userIdentity: AuthUserIdentityPort,
    @Inject(VERIFICATION_TOKEN_REPOSITORY_PORT)
    private readonly verificationTokens: VerificationTokenRepositoryPort,
    @Inject(AUTH_EMAIL_SENDER_PORT)
    private readonly emailSender: AuthEmailSenderPort,
  ) {}

  async execute(
    userId: string,
    now = new Date(),
  ): Promise<{ message: string; expiresAt: Date }> {
    const user = await this.userIdentity.findById(userId);
    if (!user) {
      throw new AuthUserNotFoundError();
    }

    const otp = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const token = VerificationToken.create({
      userId,
      token: otp,
      expiresAt: new Date(now.getTime() + VERIFICATION_OTP_TTL_MS),
    });
    await this.verificationTokens.replaceForUser(userId, token);
    await this.emailSender.sendVerification({
      userId,
      email: user.email,
      otp,
    });

    return {
      message: 'Código de verificación reenviado',
      expiresAt: token.expiresAt,
    };
  }
}
