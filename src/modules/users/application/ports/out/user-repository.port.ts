import type { User } from '../../../domain/entities/user.entity.js';
import type { UserProfileUpdate } from '../../../domain/entities/user.entity.js';

export const USER_REPOSITORY_PORT = Symbol('USER_REPOSITORY_PORT');

export interface UserRepositoryPort {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  createUnverified(input: {
    email: string;
    passwordHash: string;
    now: Date;
  }): Promise<User>;
  save(user: User): Promise<void>;
  savePassword(user: User): Promise<boolean>;
  verifyEmail(id: string): Promise<boolean>;
  updateProfile(id: string, changes: UserProfileUpdate): Promise<boolean>;
  addFcmToken(id: string, token: string): Promise<boolean>;
  removeFcmToken(id: string, token: string): Promise<boolean>;
  deleteById(id: string): Promise<boolean>;
}
