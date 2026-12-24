import type { AuthenticatedUser } from '../../../domain/value-objects/authenticated-user.vo.js';

export const TOKEN_SERVICE_PORT = Symbol('TOKEN_SERVICE_PORT');

export interface TokenServicePort {
  sign(user: AuthenticatedUser): Promise<string>;
  verify(token: string): Promise<AuthenticatedUser>;
}
