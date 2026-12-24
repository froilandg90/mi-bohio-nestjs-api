import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class InvalidAppVersionPolicyError extends DomainError {
  constructor(message: string) {
    super('INVALID_APP_VERSION_POLICY', 'VALIDATION', message);
  }
}
