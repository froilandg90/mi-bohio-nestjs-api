import { Injectable } from '@nestjs/common';
import { DeleteUserAuthTokensUseCase } from '../../../../../auth/application/use-cases/delete-user-auth-tokens.use-case.js';
import type { AccountAuthDataCleanupPort } from '../../../../application/ports/out/account-deletion.port.js';

@Injectable()
export class AuthAccountAclAdapter implements AccountAuthDataCleanupPort {
  constructor(
    private readonly deleteUserAuthTokens: DeleteUserAuthTokensUseCase,
  ) {}

  deleteForUser(userId: string): Promise<void> {
    return this.deleteUserAuthTokens.execute(userId);
  }
}
