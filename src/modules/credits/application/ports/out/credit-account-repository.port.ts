import type { CreditAccount } from '../../../domain/entities/credit-account.entity.js';

export const CREDIT_ACCOUNT_REPOSITORY_PORT = Symbol(
  'CREDIT_ACCOUNT_REPOSITORY_PORT',
);

export interface CreditAccountRepositoryPort {
  findByUserId(userId: string): Promise<CreditAccount | null>;
  deleteByUserId(userId: string): Promise<void>;
}
