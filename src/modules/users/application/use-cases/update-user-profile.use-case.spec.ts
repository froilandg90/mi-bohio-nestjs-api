import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import type { UserProfileOutput } from './get-user-profile.use-case.js';
import { GetUserProfileUseCase } from './get-user-profile.use-case.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { UpdateUserProfileUseCase } from './update-user-profile.use-case.js';

describe('UpdateUserProfileUseCase', () => {
  const findById = vi.fn<UserRepositoryPort['findById']>();
  const updateProfile = vi.fn<UserRepositoryPort['updateProfile']>();
  const getProfile = vi.fn<GetUserProfileUseCase['execute']>();
  const userRepository: UserRepositoryPort = {
    findById,
    findByEmail: vi.fn(),
    createUnverified: vi.fn(),
    save: vi.fn(),
    savePassword: vi.fn(),
    verifyEmail: vi.fn(),
    updateProfile,
    addFcmToken: vi.fn(),
    removeFcmToken: vi.fn(),
    deleteById: vi.fn(),
  };
  const getUserProfile = {
    execute: getProfile,
  } as unknown as GetUserProfileUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('persists filtered updates and returns the complete profile projection', async () => {
    const user = createUser();
    const updatedProfile = {
      id: user.id,
      email: user.email,
      name: 'Nuevo nombre',
      isActive: true,
      subscription: {} as UserProfileOutput['subscription'],
    } satisfies UserProfileOutput;
    const referenceDate = new Date('2026-12-24T12:00:00.000Z');
    findById.mockResolvedValue(user);
    updateProfile.mockResolvedValue(true);
    getProfile.mockResolvedValue(updatedProfile);

    const result = await new UpdateUserProfileUseCase(
      userRepository,
      getUserProfile,
    ).execute(
      user.id!,
      {
        name: 'Nuevo nombre',
        surname: '',
        phone: undefined,
        address: 'Nueva dirección',
      },
      referenceDate,
    );

    expect(updateProfile).toHaveBeenCalledWith(user.id, {
      name: 'Nuevo nombre',
      address: 'Nueva dirección',
    });
    expect(getProfile).toHaveBeenCalledWith(user.id, referenceDate);
    expect(result).toBe(updatedProfile);
  });

  it('does not write when all supplied values are empty', async () => {
    const user = createUser();
    findById.mockResolvedValue(user);
    getProfile.mockResolvedValue({
      id: user.id!,
      email: user.email,
      isActive: true,
      subscription: {} as UserProfileOutput['subscription'],
    });

    await new UpdateUserProfileUseCase(
      userRepository,
      getUserProfile,
    ).execute(user.id!, {
      name: '',
      surname: '',
      phone: '',
      address: '',
    });

    expect(updateProfile).not.toHaveBeenCalled();
    expect(getProfile).toHaveBeenCalledWith(user.id, expect.any(Date));
  });

  it('throws not found when the authenticated user no longer exists', async () => {
    findById.mockResolvedValue(null);

    await expect(
      new UpdateUserProfileUseCase(
        userRepository,
        getUserProfile,
      ).execute('66f000000000000000000099', { name: 'Nuevo' }),
    ).rejects.toThrow(UserNotFoundError);
    expect(updateProfile).not.toHaveBeenCalled();
    expect(getProfile).not.toHaveBeenCalled();
  });

  it('throws not found if the user was removed before the atomic update', async () => {
    findById.mockResolvedValue(createUser());
    updateProfile.mockResolvedValue(false);

    await expect(
      new UpdateUserProfileUseCase(
        userRepository,
        getUserProfile,
      ).execute('66f000000000000000000001', { name: 'Nuevo' }),
    ).rejects.toThrow(UserNotFoundError);
    expect(getProfile).not.toHaveBeenCalled();
  });
});

function createUser(): User {
  return User.reconstitute({
    id: '66f000000000000000000001',
    email: 'person@example.com',
    name: 'Nombre anterior',
    surname: 'Apellido anterior',
    phone: '+5350000000',
    address: 'Dirección anterior',
    isActive: true,
    fcmTokens: [],
    subscription: {
      plan: 'FREE',
      status: 'ACTIVE',
      ads: [],
    },
  });
}
