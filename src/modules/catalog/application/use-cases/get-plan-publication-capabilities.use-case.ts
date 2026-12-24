import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_PLAN_REPOSITORY_PORT,
  PLAN_PUBLICATION_CONFIG_PORT,
} from '../ports/out/catalog-plan-repository.port.js';
import type {
  CatalogPlanRepositoryPort,
  PlanPublicationConfigPort,
} from '../ports/out/catalog-plan-repository.port.js';
import {
  CatalogPlanNotFoundError,
  InvalidPublicationAllowanceError,
} from '../../domain/errors/catalog.errors.js';

@Injectable()
export class GetPlanPublicationCapabilitiesUseCase {
  constructor(
    @Inject(CATALOG_PLAN_REPOSITORY_PORT)
    private readonly repository: CatalogPlanRepositoryPort,
    @Inject(PLAN_PUBLICATION_CONFIG_PORT)
    private readonly config: PlanPublicationConfigPort,
  ) {}

  async execute(subscriptionPlan: string): Promise<{
    included: number | null;
    periodDays?: number;
    visibleWindowDays?: number;
  }> {
    const catalogPlan =
      subscriptionPlan === 'DESTACADO' ? 'PAID' : subscriptionPlan;
    const catalogPlanDetails =
      await this.repository.findPublicationAllowance(catalogPlan);
    if (!catalogPlanDetails) {
      throw new CatalogPlanNotFoundError(catalogPlan);
    }

    const storedIncluded = catalogPlanDetails.included;
    let included: number | null;
    if (storedIncluded === null) {
      included = null;
    } else if (storedIncluded === undefined) {
      included =
        catalogPlan === 'ADMIN' ? null : catalogPlan === 'FREE' ? 1 : 4;
    } else if (
      Number.isInteger(storedIncluded) &&
      storedIncluded >= 1
    ) {
      included = storedIncluded;
    } else {
      throw new InvalidPublicationAllowanceError(catalogPlan);
    }

    if (catalogPlan !== 'FREE') {
      return { included };
    }

    return {
      included,
      periodDays: this.config.freePlanActiveDays,
      visibleWindowDays: this.config.freePlanPublicationWindowDays,
    };
  }
}
