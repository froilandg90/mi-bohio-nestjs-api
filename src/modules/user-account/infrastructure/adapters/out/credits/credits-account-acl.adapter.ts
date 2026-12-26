import { Injectable } from '@nestjs/common';
import { DeleteUserCreditAccountUseCase } from '../../../../../credits/application/use-cases/delete-user-credit-account.use-case.js';
import { GetUserCreditBalanceUseCase } from '../../../../../credits/application/use-cases/get-user-credit-balance.use-case.js';
import type { AccountCreditPort } from '../../../../application/ports/out/account-deletion.port.js';

@Injectable()
export class CreditsAccountAclAdapter implements AccountCreditPort {
  constructor(
    private readonly getUserCreditBalance: GetUserCreditBalanceUseCase,
    private readonly deleteUserCreditAccount: DeleteUserCreditAccountUseCase,
  ) {}

  getBalance(userId: string): Promise<number> {
    return this.getUserCreditBalance.execute(userId);
  }

  deleteAccount(userId: string): Promise<void> {
    return this.deleteUserCreditAccount.execute(userId);
  }
}
