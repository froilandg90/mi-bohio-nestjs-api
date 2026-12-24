import { randomInt } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { AUTH_EMAIL_SENDER_PORT } from '../ports/out/auth-email-sender.port.js';
import type { AuthEmailSenderPort } from '../ports/out/auth-email-sender.port.js';
import { AUTH_USER_IDENTITY_PORT } from '../ports/out/auth-user-identity.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import { PASSWORD_HASHER_PORT } from '../ports/out/password-hasher.port.js';
import type { PasswordHasherPort } from '../ports/out/password-hasher.port.js';
import { TOKEN_SERVICE_PORT } from '../ports/out/token-service.port.js';
import type { TokenServicePort } from '../ports/out/token-service.port.js';
import { VERIFICATION_TOKEN_REPOSITORY_PORT } from '../ports/out/verification-token-repository.port.js';
import type { VerificationTokenRepositoryPort } from '../ports/out/verification-token-repository.port.js';
import { VerificationToken } from '../../domain/entities/verification-token.entity.js';
import { EmailAlreadyInUseError } from '../../domain/errors/auth.errors.js';

@Injectable()
export class RegisterUserUseCase {
  constructor(
    @Inject(AUTH_USER_IDENTITY_PORT)
    private readonly userIdentity: AuthUserIdentityPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(VERIFICATION_TOKEN_REPOSITORY_PORT)
    private readonly verificationTokens: VerificationTokenRepositoryPort,
    @Inject(AUTH_EMAIL_SENDER_PORT)
    private readonly emailSender: AuthEmailSenderPort,
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
  ) {}

  async execute(
    input: { email: string; password: string },
    now = new Date(),
  ): Promise<{
    id: string;
    email: string;
    access_token: string;
    verified: false;
    message: string;
  }> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (await this.userIdentity.findByEmail(normalizedEmail)) {
      throw new EmailAlreadyInUseError();
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.userIdentity.createUnverified({
      email: normalizedEmail,
      passwordHash,
      now,
    });
    const otp = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const verificationToken = VerificationToken.create({
      userId: user.id,
      token: otp,
      expiresAt: new Date(now.getTime() + 15 * 60_000),
    });
    await this.verificationTokens.replaceForUser(user.id, verificationToken);
    await this.emailSender.sendVerification({
      userId: user.id,
      email: user.email,
      otp,
    });

    return {
      id: user.id,
      email: user.email,
      access_token: await this.tokenService.sign({
        id: user.id,
        username: user.username,
        email: user.email,
        verified: false,
      }),
      verified: false,
      message:
        'Usuario registrado. Revisa tu correo electrónico para verificar tu cuenta.',
    };
  }
}
