import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_PLAN_REPOSITORY_PORT,
  PLAN_PUBLICATION_CONFIG_PORT,
} from '../ports/out/catalog-plan-repository.port.js';
import type {
  CatalogPlanRepositoryPort,
  PlanPublicationConfigPort,
} from '../ports/out/catalog-plan-repository.port.js';
import type { CatalogPlan } from '../../domain/entities/catalog-plan.entity.js';

export interface CatalogPlanListItemOutput {
  plan: string;
  description?: string;
  advantages?: string[];
  visible?: boolean;
  publicationAllowance?: number | null;
  capabilities: Record<string, unknown> & {
    publications: Record<string, unknown>;
  };
}

export interface CatalogPlanListingOutput {
  data: CatalogPlanListItemOutput[];
}

@Injectable()
export class ListVisibleCatalogPlansUseCase {
  constructor(
    @Inject(CATALOG_PLAN_REPOSITORY_PORT)
    private readonly repository: CatalogPlanRepositoryPort,
    @Inject(PLAN_PUBLICATION_CONFIG_PORT)
    private readonly config: PlanPublicationConfigPort,
  ) {}

  async execute(): Promise<CatalogPlanListingOutput> {
    const plans = await this.repository.findVisiblePlans();
    return {
      data: plans.map((plan) => toPublicPlan(plan, this.config)),
    };
  }
}

function toPublicPlan(
  plan: CatalogPlan,
  config: PlanPublicationConfigPort,
): CatalogPlanListItemOutput {
  const props = plan.toPrimitives();
  const capabilities = isRecord(props.capabilities) ? props.capabilities : {};
  const storedPublications = isRecord(capabilities.publications)
    ? capabilities.publications
    : {};
  const otherPublicationCapabilities = { ...storedPublications };
  delete otherPublicationCapabilities.periodDays;
  delete otherPublicationCapabilities.visibleWindowDays;
  const included = plan.publicationAllowance;
  const publications: Record<string, unknown> = {
    ...otherPublicationCapabilities,
    included,
    unlimited: included === null,
  };

  if (plan.plan === 'FREE') {
    publications.periodDays = config.freePlanActiveDays;
    publications.visibleWindowDays = config.freePlanPublicationWindowDays;
  }

  const output: CatalogPlanListItemOutput = {
    plan: plan.plan,
    capabilities: {
      ...capabilities,
      publications,
    },
  };
  if (typeof props.description === 'string') {
    output.description = props.description;
  }
  if (
    Array.isArray(props.advantages) &&
    props.advantages.every((advantage) => typeof advantage === 'string')
  ) {
    output.advantages = props.advantages;
  }
  if (typeof props.visible === 'boolean') {
    output.visible = props.visible;
  }
  if (
    props.publicationAllowance === null ||
    (typeof props.publicationAllowance === 'number' &&
      Number.isFinite(props.publicationAllowance))
  ) {
    output.publicationAllowance = props.publicationAllowance;
  }
  return output;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
