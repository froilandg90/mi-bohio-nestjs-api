import { Injectable } from '@nestjs/common';
import { CreateUnverifiedUserUseCase } from '../../../../../users/application/use-cases/create-unverified-user.use-case.js';
import { FindUserByEmailForAuthUseCase } from '../../../../../users/application/use-cases/find-user-by-email-for-auth.use-case.js';
import { FindUserForAuthUseCase } from '../../../../../users/application/use-cases/find-user-for-auth.use-case.js';
import { VerifyUserEmailUseCase } from '../../../../../users/application/use-cases/verify-user-email.use-case.js';
import {
  UserAlreadyExistsError,
  UserNotFoundError,
} from '../../../../../users/domain/errors/user.errors.js';
import type { AuthUserIdentityPort } from '../../../../application/ports/out/auth-user-identity.port.js';
import {
  AuthUserNotFoundError,
  EmailAlreadyInUseError,
} from '../../../../domain/errors/auth.errors.js';
import type { AuthUserIdentity } from '../../../../domain/value-objects/authenticated-user.vo.js';

@Injectable()
export class InProcessUserIdentityAdapter implements AuthUserIdentityPort {
  constructor(
    private readonly findUserByEmail: FindUserByEmailForAuthUseCase,
    private readonly findUserById: FindUserForAuthUseCase,
    private readonly createUser: CreateUnverifiedUserUseCase,
    private readonly verifyUserEmail: VerifyUserEmailUseCase,
  ) {}

  async findByEmail(email: string): Promise<AuthUserIdentity | null> {
    const user = await this.findUserByEmail.execute(email);
    if (!user?.id) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      username: user.name ?? '',
      passwordHash: user.passwordHash,
      isActive: user.isActive,
    };
  }

  async findById(id: string): Promise<AuthUserIdentity | null> {
    const user = await this.findUserById.execute(id);
    if (!user?.id) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      username: user.name ?? '',
      passwordHash: user.passwordHash,
      isActive: user.isActive,
    };
  }

  async verifyEmail(id: string): Promise<AuthUserIdentity> {
    try {
      const user = await this.verifyUserEmail.execute(id);
      if (!user.id) {
        throw new AuthUserNotFoundError();
      }

      return {
        id: user.id,
        email: user.email,
        username: user.name ?? '',
        isActive: user.isActive,
      };
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        throw new AuthUserNotFoundError();
      }
      throw error;
    }
  }

  async createUnverified(input: {
    email: string;
    passwordHash: string;
    now: Date;
  }): Promise<AuthUserIdentity> {
    try {
      const user = await this.createUser.execute(input);
      if (!user.id) {
        throw new Error('Created user has no identifier');
      }
      return {
        id: user.id,
        email: user.email,
        username: user.name ?? '',
        isActive: user.isActive,
      };
    } catch (error) {
      if (error instanceof UserAlreadyExistsError) {
        throw new EmailAlreadyInUseError();
      }
      throw error;
    }
  }
}
