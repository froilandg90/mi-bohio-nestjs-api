import { Inject, Injectable } from '@nestjs/common';
import { APP_VERSION_POLICY_REPOSITORY_PORT } from '../ports/out/app-version-policy-repository.port.js';
import type { AppVersionPolicyRepositoryPort } from '../ports/out/app-version-policy-repository.port.js';
import type { AppVersionPolicy, MobilePlatform } from '../../domain/entities/app-version-policy.entity.js';

@Injectable()
export class GetAppVersionPolicyUseCase {
  constructor(
    @Inject(APP_VERSION_POLICY_REPOSITORY_PORT)
    private readonly repository: AppVersionPolicyRepositoryPort,
  ) {}

  execute(platform: MobilePlatform): Promise<AppVersionPolicy | null> {
    return this.repository.findByPlatform(platform);
  }
}
