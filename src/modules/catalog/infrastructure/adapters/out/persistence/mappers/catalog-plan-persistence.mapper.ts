import { CatalogPlan } from '../../../../../domain/entities/catalog-plan.entity.js';
import type { CatalogPlanProps } from '../../../../../domain/entities/catalog-plan.entity.js';

export class CatalogPlanPersistenceMapper {
  static toDomain(
    row: Record<string, unknown> & { _id: unknown },
  ): CatalogPlan {
    const fields = { ...row };
    delete fields._id;
    return CatalogPlan.reconstitute({
      ...fields,
      plan: typeof fields.plan === 'string'
        ? fields.plan
        : '',
    } as CatalogPlanProps);
  }
}
