import { Inject, Injectable } from '@nestjs/common';
import { CREDIT_ACCOUNT_REPOSITORY_PORT } from '../ports/out/credit-account-repository.port.js';
import type { CreditAccountRepositoryPort } from '../ports/out/credit-account-repository.port.js';

@Injectable()
export class GetUserCreditBalanceUseCase {
  constructor(
    @Inject(CREDIT_ACCOUNT_REPOSITORY_PORT)
    private readonly repository: CreditAccountRepositoryPort,
  ) {}

  async execute(userId: string): Promise<number> {
    const account = await this.repository.findByUserId(userId);
    return account?.balanceCredits ?? 0;
  }
}
