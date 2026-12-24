import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class CatalogPlanNotFoundError extends DomainError {
  constructor(plan: string) {
    super(
      'CATALOG_PLAN_NOT_FOUND',
      'EXTERNAL_FAILURE',
      `Catalog plan ${plan} is missing`,
    );
  }
}

export class InvalidPublicationAllowanceError extends DomainError {
  constructor(plan: string) {
    super(
      'INVALID_PUBLICATION_ALLOWANCE',
      'INVARIANT',
      `Invalid publication allowance for plan ${plan}`,
    );
  }
}
