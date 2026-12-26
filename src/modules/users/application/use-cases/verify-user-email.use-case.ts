import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/out/user-repository.port.js';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';

@Injectable()
export class VerifyUserEmailUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute(userId: string) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    user.verifyEmail();
    const updated = await this.userRepository.verifyEmail(userId);
    if (!updated) {
      throw new UserNotFoundError();
    }

    return user;
  }
}
