import { Inject, Injectable } from '@nestjs/common';
import { AUTH_USER_IDENTITY_PORT } from '../ports/out/auth-user-identity.port.js';
import type { AuthUserIdentityPort } from '../ports/out/auth-user-identity.port.js';
import { PASSWORD_HASHER_PORT } from '../ports/out/password-hasher.port.js';
import type { PasswordHasherPort } from '../ports/out/password-hasher.port.js';
import { TOKEN_SERVICE_PORT } from '../ports/out/token-service.port.js';
import type { TokenServicePort } from '../ports/out/token-service.port.js';
import {
  AuthUserNotFoundError,
  InvalidCredentialsError,
} from '../../domain/errors/auth.errors.js';

@Injectable()
export class LoginUserUseCase {
  constructor(
    @Inject(AUTH_USER_IDENTITY_PORT)
    private readonly userIdentity: AuthUserIdentityPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
  ) {}

  async execute(input: {
    email: string;
    password: string;
  }): Promise<{
    access_token: string;
    id: string;
    user_name: string;
    verified: boolean;
  }> {
    const user = await this.userIdentity.findByEmail(input.email.trim());
    if (!user?.passwordHash) {
      await this.passwordHasher.dummyVerify(input.password);
      throw new AuthUserNotFoundError();
    }

    if (!(await this.passwordHasher.verify(input.password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }

    const username = user.username ?? '';
    const verified = user.isActive !== false;
    return {
      access_token: await this.tokenService.sign({
        id: user.id,
        username,
        email: user.email,
        verified,
      }),
      id: user.id,
      user_name: username,
      verified,
    };
  }
}
