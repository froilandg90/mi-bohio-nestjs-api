import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/out/user-repository.port.js';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';

@Injectable()
export class UpdateUserPasswordHashUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute(input: { userId: string; passwordHash: string }): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    user.changePasswordHash(input.passwordHash);
    const saved = await this.userRepository.savePassword(user);
    if (!saved) {
      throw new UserNotFoundError();
    }
  }
}
