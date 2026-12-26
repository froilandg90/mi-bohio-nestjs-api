import type { AuthUserIdentity } from '../../../domain/value-objects/authenticated-user.vo.js';

export const AUTH_USER_IDENTITY_PORT = Symbol('AUTH_USER_IDENTITY_PORT');

export interface AuthUserIdentityPort {
  findByEmail(email: string): Promise<AuthUserIdentity | null>;
  findById(id: string): Promise<AuthUserIdentity | null>;
  verifyEmail(id: string): Promise<AuthUserIdentity>;
  createUnverified(input: {
    email: string;
    passwordHash: string;
    now: Date;
  }): Promise<AuthUserIdentity>;
}
