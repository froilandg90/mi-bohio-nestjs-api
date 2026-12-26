import { Inject, Injectable } from '@nestjs/common';
import { CREDIT_ACCOUNT_REPOSITORY_PORT } from '../ports/out/credit-account-repository.port.js';
import type { CreditAccountRepositoryPort } from '../ports/out/credit-account-repository.port.js';

@Injectable()
export class DeleteUserCreditAccountUseCase {
  constructor(
    @Inject(CREDIT_ACCOUNT_REPOSITORY_PORT)
    private readonly repository: CreditAccountRepositoryPort,
  ) {}

  execute(userId: string): Promise<void> {
    return this.repository.deleteByUserId(userId);
  }
}
