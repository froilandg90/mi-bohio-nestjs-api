import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import type { PlanCapabilitiesLookupPort } from '../ports/out/plan-capabilities-lookup.port.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import { GetUserSubscriptionUseCase } from './get-user-subscription.use-case.js';

describe('GetUserSubscriptionUseCase', () => {
  const findById = vi.fn<UserRepositoryPort['findById']>();
  const save = vi.fn<UserRepositoryPort['save']>();
  const getForSubscriptionPlan =
    vi.fn<PlanCapabilitiesLookupPort['getForSubscriptionPlan']>();
  const userRepository: UserRepositoryPort = {
    findById,
    findByEmail: vi.fn(),
    createUnverified: vi.fn(),
    save,
    savePassword: vi.fn(),
    verifyEmail: vi.fn(),
    updateProfile: vi.fn(),
    addFcmToken: vi.fn(),
    removeFcmToken: vi.fn(),
    deleteById: vi.fn(),
  };
  const planCapabilities: PlanCapabilitiesLookupPort = {
    getForSubscriptionPlan,
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns the profile-compatible subscription projection and persists refreshed state', async () => {
    const user = User.reconstitute({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      createdAt: new Date('2026-09-01T00:00:00.000Z'),
      fcmTokens: [],
      subscription: {
        plan: 'PAID',
        status: 'ACTIVE',
        startedAt: new Date('2026-09-01T00:00:00.000Z'),
        expiresAt: new Date('2026-10-01T00:00:00.000Z'),
        ads: [],
      },
    });
    findById.mockResolvedValue(user);
    getForSubscriptionPlan.mockResolvedValue({
      included: 4,
    });

    const result = await new GetUserSubscriptionUseCase(
      userRepository,
      planCapabilities,
    ).execute(user.id!, new Date('2026-12-24T00:00:00.000Z'));

    expect(result).toMatchObject({
      plan: 'FREE',
      status: 'ACTIVE',
      capabilities: {
        publications: {
          included: 4,
          unlimited: false,
        },
      },
      eligibleForPush: false,
    });
    expect(save).toHaveBeenCalledWith(user);
    expect(getForSubscriptionPlan).toHaveBeenCalledWith('FREE');
  });

  it('throws the domain not-found error when the user does not exist', async () => {
    findById.mockResolvedValue(null);

    await expect(
      new GetUserSubscriptionUseCase(
        userRepository,
        planCapabilities,
      ).execute('66f000000000000000000099'),
    ).rejects.toThrow(UserNotFoundError);
    expect(getForSubscriptionPlan).not.toHaveBeenCalled();
  });
});
