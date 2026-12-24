export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  verified: boolean;
}

export interface AuthUserIdentity {
  id: string;
  email: string;
  username: string;
  passwordHash?: string;
  isActive?: boolean;
}
