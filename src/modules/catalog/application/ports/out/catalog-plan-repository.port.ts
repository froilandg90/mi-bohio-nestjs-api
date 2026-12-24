export const CATALOG_PLAN_REPOSITORY_PORT = Symbol(
  'CATALOG_PLAN_REPOSITORY_PORT',
);

export interface CatalogPlanRepositoryPort {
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
