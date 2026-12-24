import { Injectable } from '@nestjs/common';
import { GetPlanPublicationCapabilitiesUseCase } from '../../../../../catalog/application/use-cases/get-plan-publication-capabilities.use-case.js';
import type { PlanCapabilitiesLookupPort } from '../../../../application/ports/out/plan-capabilities-lookup.port.js';

@Injectable()
export class InProcessPlanCapabilitiesAdapter
  implements PlanCapabilitiesLookupPort
{
  constructor(
    private readonly getPlanPublicationCapabilities: GetPlanPublicationCapabilitiesUseCase,
  ) {}

  getForSubscriptionPlan(plan: string) {
    return this.getPlanPublicationCapabilities.execute(plan);
  }
}
