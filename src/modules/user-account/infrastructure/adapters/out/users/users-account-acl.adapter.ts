import { Injectable } from '@nestjs/common';
import { DeleteUserRecordUseCase } from '../../../../../users/application/use-cases/delete-user-record.use-case.js';
import { FindUserForAuthUseCase } from '../../../../../users/application/use-cases/find-user-for-auth.use-case.js';
import type { AccountUserPort } from '../../../../application/ports/out/account-deletion.port.js';

@Injectable()
export class UsersAccountAclAdapter implements AccountUserPort {
  constructor(
    private readonly findUser: FindUserForAuthUseCase,
    private readonly deleteUserRecord: DeleteUserRecordUseCase,
  ) {}

  async exists(userId: string): Promise<boolean> {
    return (await this.findUser.execute(userId)) !== null;
  }

  delete(userId: string): Promise<void> {
    return this.deleteUserRecord.execute(userId);
  }
}
