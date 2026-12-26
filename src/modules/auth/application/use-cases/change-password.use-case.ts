import { Inject, Injectable } from '@nestjs/common';
import { UpdateUserPasswordHashUseCase } from '../../../users/application/use-cases/update-user-password-hash.use-case.js';
import { AUTH_USER_IDENTITY_PORT } from '../ports/out/auth-user-identity.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import { PASSWORD_HASHER_PORT } from '../ports/out/password-hasher.port.js';
import type { PasswordHasherPort } from '../ports/out/password-hasher.port.js';
import { PASSWORD_RESET_TOKEN_REPOSITORY_PORT } from '../ports/out/password-reset-token-repository.port.js';
import type { PasswordResetTokenRepositoryPort } from '../ports/out/password-reset-token-repository.port.js';
import type { AuthenticatedUser } from '../../domain/value-objects/authenticated-user.vo.js';
import {
  AuthUserNotFoundError,
  CurrentPasswordIncorrectError,
  CurrentPasswordRequiredError,
  NewPasswordTooShortError,
  PasswordResetCredentialsRequiredError,
  PasswordResetTokenExpiredError,
  PasswordResetTokenNotFoundError,
} from '../../domain/errors/auth.errors.js';

export interface ChangePasswordInput {
  userId?: string;
  token?: string;
  currentPassword?: string;
  newPassword: string;
}

@Injectable()
export class ChangePasswordUseCase {
  constructor(
    @Inject(AUTH_USER_IDENTITY_PORT)
    private readonly userIdentity: AuthUserIdentityPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(PASSWORD_RESET_TOKEN_REPOSITORY_PORT)
    private readonly passwordResetTokens: PasswordResetTokenRepositoryPort,
    private readonly updateUserPassword: UpdateUserPasswordHashUseCase,
  ) {}

  async execute(
    input: ChangePasswordInput,
    authenticatedUser?: Pick<AuthenticatedUser, 'id'>,
    now = new Date(),
  ): Promise<{ message: string }> {
    if (input.newPassword.length < 8) {
      throw new NewPasswordTooShortError();
    }

    if (authenticatedUser) {
      await this.changeAuthenticatedPassword(input, authenticatedUser.id);
    } else {
      await this.changePasswordWithResetToken(input, now);
    }

    return { message: 'Contraseña actualizada exitosamente' };
  }

  private async changeAuthenticatedPassword(
    input: ChangePasswordInput,
    userId: string,
  ): Promise<void> {
    const user = await this.userIdentity.findById(userId);
    if (!user) {
      throw new AuthUserNotFoundError();
    }
    if (!input.currentPassword) {
      throw new CurrentPasswordRequiredError();
    }
    if (
      !user.passwordHash ||
      !(await this.passwordHasher.verify(
        input.currentPassword,
        user.passwordHash,
      ))
    ) {
      throw new CurrentPasswordIncorrectError();
    }

    const passwordHash = await this.passwordHasher.hash(input.newPassword);
    await this.updateUserPassword.execute({ userId, passwordHash });
    await this.passwordResetTokens.deleteForUser(userId);
  }

  private async changePasswordWithResetToken(
    input: ChangePasswordInput,
    now: Date,
  ): Promise<void> {
    if (!input.userId || !input.token) {
      throw new PasswordResetCredentialsRequiredError();
    }
    const user = await this.userIdentity.findById(input.userId);
    if (!user) {
      throw new AuthUserNotFoundError();
    }

    const token = await this.passwordResetTokens.consumeForUser(
      input.userId,
      input.token,
    );
    if (!token) {
      throw new PasswordResetTokenNotFoundError();
    }
    if (token.isExpired(now)) {
      throw new PasswordResetTokenExpiredError();
    }

    const passwordHash = await this.passwordHasher.hash(input.newPassword);
    await this.updateUserPassword.execute({
      userId: input.userId,
      passwordHash,
    });
    await this.passwordResetTokens.deleteForUser(input.userId);
  }
}
