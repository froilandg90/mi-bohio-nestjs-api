import type { AppVersionPolicy, MobilePlatform } from '../../../domain/entities/app-version-policy.entity.js';

export const APP_VERSION_POLICY_REPOSITORY_PORT = Symbol(
  'APP_VERSION_POLICY_REPOSITORY_PORT',
);

export interface AppVersionPolicyRepositoryPort {
  findByPlatform(platform: MobilePlatform): Promise<AppVersionPolicy | null>;
}
