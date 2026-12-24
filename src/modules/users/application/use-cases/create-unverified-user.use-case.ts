import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/out/user-repository.port.js';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';

@Injectable()
export class CreateUnverifiedUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  execute(input: { email: string; passwordHash: string; now: Date }) {
    return this.userRepository.createUnverified(input);
  }
}
