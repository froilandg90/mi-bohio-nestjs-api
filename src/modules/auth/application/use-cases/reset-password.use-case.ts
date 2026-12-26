import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { AUTH_EMAIL_SENDER_PORT } from '../ports/out/auth-email-sender.port.js';
import type { AuthEmailSenderPort } from '../ports/out/auth-email-sender.port.js';
import { AUTH_USER_IDENTITY_PORT } from '../ports/out/auth-user-identity.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import { PASSWORD_RESET_TOKEN_REPOSITORY_PORT } from '../ports/out/password-reset-token-repository.port.js';
import type { PasswordResetTokenRepositoryPort } from '../ports/out/password-reset-token-repository.port.js';
import { PasswordResetToken } from '../../domain/entities/password-reset-token.entity.js';
import { AuthEmailNotFoundError } from '../../domain/errors/auth.errors.js';

const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60_000;

@Injectable()
export class ResetPasswordUseCase {
  constructor(
    @Inject(AUTH_USER_IDENTITY_PORT)
    private readonly userIdentity: AuthUserIdentityPort,
    @Inject(PASSWORD_RESET_TOKEN_REPOSITORY_PORT)
    private readonly passwordResetTokens: PasswordResetTokenRepositoryPort,
    @Inject(AUTH_EMAIL_SENDER_PORT)
    private readonly emailSender: AuthEmailSenderPort,
  ) {}

  async execute(
    email: string,
    now = new Date(),
  ): Promise<{ message: string }> {
    const user = await this.userIdentity.findByEmail(email.trim());
    if (!user?.id) {
      throw new AuthEmailNotFoundError();
    }

    const token = PasswordResetToken.create({
      userId: user.id,
      token: randomBytes(32).toString('hex'),
      expiresAt: new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS),
    });
    await this.passwordResetTokens.replaceForUser(user.id, token);
    await this.emailSender.sendPasswordReset({
      userId: user.id,
      email: user.email,
      token: token.token,
    });

    return { message: 'Correo de recuperación enviado' };
  }
}
