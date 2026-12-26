import { Injectable } from '@nestjs/common';
import { GetPlanPublicationCapabilitiesUseCase } from '../../../../../catalog/application/use-cases/get-plan-publication-capabilities.use-case.js';
import { GetUserSubscriptionUseCase } from '../../../../../users/application/use-cases/get-user-subscription.use-case.js';
import type {
  PublicationAccountLookupPort,
} from '../../../../application/ports/out/publication-eligibility.port.js';
import type { PublicationAccount } from '../../../../domain/services/publication-eligibility.policy.js';

@Injectable()
export class InProcessPublicationAccountLookupAdapter
  implements PublicationAccountLookupPort
{
  constructor(
    private readonly getUserSubscription: GetUserSubscriptionUseCase,
    private readonly getPlanPublicationCapabilities: GetPlanPublicationCapabilitiesUseCase,
  ) {}

  async getForPublication(
    userId: string,
    referenceDate: Date,
  ): Promise<PublicationAccount> {
    const subscription = await this.getUserSubscription.execute(
      userId,
      referenceDate,
    );
    const freeCapabilities = subscription.plan === 'FREE'
      ? subscription.capabilities.publications
      : await this.getPlanPublicationCapabilities.execute('FREE');
    const freePublicationWindowDays =
      freeCapabilities.visibleWindowDays ?? 15;

    return {
      plan: subscription.plan,
      status: subscription.status,
      startedAt: subscription.startedAt,
      expiresAt: subscription.expiresAt,
      included: subscription.capabilities.publications.included,
      freePublicationWindowDays,
    };
  }
}
