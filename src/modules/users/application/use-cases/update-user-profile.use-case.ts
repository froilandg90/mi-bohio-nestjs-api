import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/out/user-repository.port.js';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import type { UserProfileUpdate } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { GetUserProfileUseCase } from './get-user-profile.use-case.js';
import type { UserProfileOutput } from './get-user-profile.use-case.js';

@Injectable()
export class UpdateUserProfileUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    private readonly getUserProfile: GetUserProfileUseCase,
  ) {}

  async execute(
    userId: string,
    input: UserProfileUpdate,
    referenceDate = new Date(),
  ): Promise<UserProfileOutput> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    const changes = user.updateProfile(input);
    if (Object.keys(changes).length > 0) {
      const matched = await this.userRepository.updateProfile(
        userId,
        changes,
      );
      if (!matched) {
        throw new UserNotFoundError();
      }
    }

    return this.getUserProfile.execute(userId, referenceDate);
  }
}
