import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/out/user-repository.port.js';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';

@Injectable()
export class DeleteUserRecordUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute(userId: string): Promise<void> {
    const deleted = await this.userRepository.deleteById(userId);
    if (!deleted) {
      throw new UserNotFoundError();
    }
  }
}
