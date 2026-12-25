import type { CatalogPlan } from '../../../domain/entities/catalog-plan.entity.js';

export const CATALOG_PLAN_REPOSITORY_PORT = Symbol(
  'CATALOG_PLAN_REPOSITORY_PORT',
);

export interface CatalogPlanRepositoryPort {
  findVisiblePlans(): Promise<CatalogPlan[]>;
  findPublicationAllowance(plan: string): Promise<{
    included?: number | null;
  } | null>;
}

export const PLAN_PUBLICATION_CONFIG_PORT = Symbol(
  'PLAN_PUBLICATION_CONFIG_PORT',
);

export interface PlanPublicationConfigPort {
  freePlanActiveDays: number;
  freePlanPublicationWindowDays: number;
}
