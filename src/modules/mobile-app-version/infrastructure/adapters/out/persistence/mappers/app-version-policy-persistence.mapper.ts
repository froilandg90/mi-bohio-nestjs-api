import { AppVersionPolicy } from '../../../../../domain/entities/app-version-policy.entity.js';
import type { AppVersionPolicyProps } from '../../../../../domain/entities/app-version-policy.entity.js';
import type { AppVersionPolicyOrmEntity } from '../entities/app-version-policy.schema.js';

export class AppVersionPolicyPersistenceMapper {
  static toDomain(row: AppVersionPolicyOrmEntity): AppVersionPolicy {
    return AppVersionPolicy.reconstitute({
      platform: row.platform,
      enabled: row.enabled,
      latest: row.latest,
      minimumSupported: row.minimumSupported,
      updateUrl: row.updateUrl,
      optionalMessage: row.optionalMessage,
      requiredMessage: row.requiredMessage,
      updatedAt: row.updatedAt,
    } satisfies AppVersionPolicyProps);
  }
}
