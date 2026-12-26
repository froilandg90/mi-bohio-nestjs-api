import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { RegisterUserFcmTokenUseCase } from './register-user-fcm-token.use-case.js';

describe('RegisterUserFcmTokenUseCase', () => {
  const findById = vi.fn<UserRepositoryPort['findById']>();
  const addFcmToken = vi.fn<UserRepositoryPort['addFcmToken']>();
  const userRepository = {
    findById,
    addFcmToken,
  } as UserRepositoryPort;
  const user = User.reconstitute({
    id: '66f000000000000000000001',
    email: 'person@example.com',
    isActive: true,
    fcmTokens: [],
    subscription: {
      plan: 'FREE',
      status: 'ACTIVE',
      ads: [],
    },
  });
  let useCase: RegisterUserFcmTokenUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new RegisterUserFcmTokenUseCase(userRepository);
    findById.mockResolvedValue(user);
    addFcmToken.mockResolvedValue(true);
  });

  it('registers a token for the existing user', async () => {
    await useCase.execute(user.id!, 'device-token');

    expect(findById).toHaveBeenCalledWith(user.id);
    expect(addFcmToken).toHaveBeenCalledWith(user.id, 'device-token');
  });

  it('uses the repository not-found result as a domain error', async () => {
    addFcmToken.mockResolvedValue(false);

    await expect(useCase.execute(user.id!, 'device-token')).rejects.toThrow(
      UserNotFoundError,
    );
  });

  it('rejects an empty token without persisting it', async () => {
    await expect(useCase.execute(user.id!, '')).rejects.toThrow(
      'El token de notificaciones es obligatorio',
    );
    expect(addFcmToken).not.toHaveBeenCalled();
  });

  it('does not attempt a write for a missing user', async () => {
    findById.mockResolvedValue(null);

    await expect(useCase.execute(user.id!, 'device-token')).rejects.toThrow(
      UserNotFoundError,
    );
    expect(addFcmToken).not.toHaveBeenCalled();
  });
});
