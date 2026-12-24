import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppVersionPolicyRepositoryPort } from '../ports/out/app-version-policy-repository.port.js';
import { AppVersionPolicy } from '../../domain/entities/app-version-policy.entity.js';
import { GetAppVersionPolicyUseCase } from './get-app-version-policy.use-case.js';

describe('GetAppVersionPolicyUseCase', () => {
  const findByPlatform =
    vi.fn<AppVersionPolicyRepositoryPort['findByPlatform']>();
  const repository: AppVersionPolicyRepositoryPort = {
    findByPlatform,
  };
  let useCase: GetAppVersionPolicyUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new GetAppVersionPolicyUseCase(repository);
  });

  it('looks up policy for the requested platform', async () => {
    const policy = AppVersionPolicy.create({
      platform: 'IOS',
      enabled: false,
    });
    findByPlatform.mockResolvedValue(policy);

    await expect(useCase.execute('IOS')).resolves.toBe(policy);
    expect(findByPlatform).toHaveBeenCalledWith('IOS');
  });
});
