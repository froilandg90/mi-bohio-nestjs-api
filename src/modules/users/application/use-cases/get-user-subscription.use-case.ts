import { Inject, Injectable } from '@nestjs/common';
import { PLAN_CAPABILITIES_LOOKUP_PORT } from '../ports/out/plan-capabilities-lookup.port.js';
import type { PlanCapabilitiesLookupPort } from '../ports/out/plan-capabilities-lookup.port.js';
import { USER_REPOSITORY_PORT } from '../ports/out/user-repository.port.js';
import type { UserRepositoryPort } from '../ports/out/user-repository.port.js';
import { projectUserSubscription } from '../read-models/user-subscription.projection.js';
import { UserNotFoundError } from '../../domain/errors/user.errors.js';
import type { UserSubscriptionOutput } from '../read-models/user-subscription.projection.js';

@Injectable()
export class GetUserSubscriptionUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(PLAN_CAPABILITIES_LOOKUP_PORT)
    private readonly planCapabilities: PlanCapabilitiesLookupPort,
  ) {}

  async execute(
    userId: string,
    referenceDate = new Date(),
  ): Promise<UserSubscriptionOutput> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    if (user.refreshSubscriptionState(referenceDate)) {
      await this.userRepository.save(user);
    }

    const subscription = user.subscription;
    const publicationCapabilities =
      await this.planCapabilities.getForSubscriptionPlan(subscription.plan);

    return projectUserSubscription(
      subscription,
      publicationCapabilities,
      referenceDate,
    );
  }
}
