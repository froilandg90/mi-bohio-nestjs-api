import { Inject, Injectable } from '@nestjs/common';
import { AUTH_ACCOUNT_DATA_CLEANUP_PORT } from '../ports/out/auth-account-data-cleanup.port.js';
import type { AuthAccountDataCleanupPort } from '../ports/out/auth-account-data-cleanup.port.js';

@Injectable()
export class DeleteUserAuthTokensUseCase {
  constructor(
    @Inject(AUTH_ACCOUNT_DATA_CLEANUP_PORT)
    private readonly accountData: AuthAccountDataCleanupPort,
  ) {}

  execute(userId: string): Promise<void> {
    return this.accountData.deleteTokensForUser(userId);
  }
}
