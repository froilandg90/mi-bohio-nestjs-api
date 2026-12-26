import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import type { PlanCapabilitiesLookupPort } from '../ports/out/plan-capabilities-lookup.port.js';
import { GetUserProfileUseCase } from './get-user-profile.use-case.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';

describe('GetUserProfileUseCase', () => {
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
  let useCase: GetUserProfileUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new GetUserProfileUseCase(userRepository, planCapabilities);
  });

  it('returns a profile with plan capabilities and push eligibility', async () => {
    const user = User.reconstitute({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      name: 'Person',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'PAID',
        status: 'ACTIVE',
        startedAt: new Date('2026-12-01T00:00:00.000Z'),
        expiresAt: new Date('2027-01-01T00:00:00.000Z'),
        ads: [],
      },
    });
    findById.mockResolvedValue(user);
    getForSubscriptionPlan.mockResolvedValue({
      included: 4,
    });

    const profile = await useCase.execute(
      user.id!,
      new Date('2026-12-23T00:00:00.000Z'),
    );

    expect(profile.subscription.capabilities.publications).toEqual({
      included: 4,
      unlimited: false,
    });
    expect(profile.subscription.eligibleForPush).toBe(true);
    expect(save).not.toHaveBeenCalled();
    expect(getForSubscriptionPlan).toHaveBeenCalledWith('PAID');
  });

  it('returns a semantic not-found error when the user does not exist', async () => {
    findById.mockResolvedValue(null);

    await expect(useCase.execute('66f000000000000000000099')).rejects.toThrow(
      UserNotFoundError,
    );
    expect(getForSubscriptionPlan).not.toHaveBeenCalled();
  });
});
