import type { VerificationToken } from '../../../domain/entities/verification-token.entity.js';

export const VERIFICATION_TOKEN_REPOSITORY_PORT = Symbol(
  'VERIFICATION_TOKEN_REPOSITORY_PORT',
);

export interface VerificationTokenRepositoryPort {
  replaceForUser(
    userId: string,
    token: VerificationToken,
  ): Promise<void>;
  findByUserId(userId: string): Promise<VerificationToken | null>;
  delete(token: VerificationToken): Promise<void>;
  consume(token: VerificationToken): Promise<boolean>;
}
