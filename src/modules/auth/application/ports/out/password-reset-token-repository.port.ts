import type { PasswordResetToken } from '../../../domain/entities/password-reset-token.entity.js';

export const PASSWORD_RESET_TOKEN_REPOSITORY_PORT = Symbol(
  'PASSWORD_RESET_TOKEN_REPOSITORY_PORT',
);

export interface PasswordResetTokenRepositoryPort {
  replaceForUser(userId: string, token: PasswordResetToken): Promise<void>;
  consumeForUser(
    userId: string,
    token: string,
  ): Promise<PasswordResetToken | null>;
  deleteForUser(userId: string): Promise<void>;
}
