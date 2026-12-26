import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { RemoveUserFcmTokenUseCase } from './remove-user-fcm-token.use-case.js';

describe('RemoveUserFcmTokenUseCase', () => {
  const findById = vi.fn<UserRepositoryPort['findById']>();
  const removeFcmToken = vi.fn<UserRepositoryPort['removeFcmToken']>();
  const userRepository = {
    findById,
    removeFcmToken,
  } as UserRepositoryPort;
  const user = User.reconstitute({
    id: '66f000000000000000000001',
    email: 'person@example.com',
    isActive: true,
    fcmTokens: ['device-token'],
    subscription: {
      plan: 'FREE',
      status: 'ACTIVE',
      ads: [],
    },
  });
  let useCase: RemoveUserFcmTokenUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new RemoveUserFcmTokenUseCase(userRepository);
    findById.mockResolvedValue(user);
    removeFcmToken.mockResolvedValue(true);
  });

  it('removes a token from the existing user', async () => {
    await useCase.execute(user.id!, 'device-token');

    expect(findById).toHaveBeenCalledWith(user.id);
    expect(removeFcmToken).toHaveBeenCalledWith(user.id, 'device-token');
  });

  it('throws not found when the repository cannot find the user to update', async () => {
    removeFcmToken.mockResolvedValue(false);

    await expect(useCase.execute(user.id!, 'device-token')).rejects.toThrow(
      UserNotFoundError,
    );
  });

  it('rejects an empty token without persisting it', async () => {
    await expect(useCase.execute(user.id!, '')).rejects.toThrow(
      'El token de notificaciones es obligatorio',
    );
    expect(removeFcmToken).not.toHaveBeenCalled();
  });

  it('does not attempt a write for a missing user', async () => {
    findById.mockResolvedValue(null);

    await expect(useCase.execute(user.id!, 'device-token')).rejects.toThrow(
      UserNotFoundError,
    );
    expect(removeFcmToken).not.toHaveBeenCalled();
  });
});
