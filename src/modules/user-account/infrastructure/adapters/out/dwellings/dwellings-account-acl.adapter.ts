import { Injectable } from '@nestjs/common';
import { DeleteUserDwellingsUseCase } from '../../../../../dwellings/application/use-cases/delete-user-dwellings.use-case.js';
import type { AccountDwellingsCleanupPort } from '../../../../application/ports/out/account-deletion.port.js';

@Injectable()
export class DwellingsAccountAclAdapter implements AccountDwellingsCleanupPort {
  constructor(
    private readonly deleteUserDwellings: DeleteUserDwellingsUseCase,
  ) {}

  deleteForUser(userId: string): Promise<void> {
    return this.deleteUserDwellings.execute(userId);
  }
}
