import { Injectable } from '@nestjs/common';
import { FindUserForAuthUseCase } from '../../../../../users/application/use-cases/find-user-for-auth.use-case.js';
import type { DwellingOwnerLookupPort } from '../../../../application/ports/out/dwelling-creation.port.js';

@Injectable()
export class InProcessDwellingOwnerLookupAdapter
  implements DwellingOwnerLookupPort
{
  constructor(private readonly findUser: FindUserForAuthUseCase) {}

  async findOwner(userId: string) {
    const user = await this.findUser.execute(userId);
    if (!user) {
      return null;
    }
    return {
      id: user.id ?? userId,
      name: [user.name, user.surname].filter(Boolean).join(' ').trim(),
      email: user.email,
      phone: user.phone,
    };
  }
}
