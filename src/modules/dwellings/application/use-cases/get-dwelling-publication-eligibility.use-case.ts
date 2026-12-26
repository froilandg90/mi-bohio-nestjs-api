import { Inject, Injectable } from '@nestjs/common';
import {
  DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT,
  PUBLICATION_ACCOUNT_LOOKUP_PORT,
} from '../ports/out/publication-eligibility.port.js';
import type {
  DwellingPublicationEligibilityRepositoryPort,
  PublicationAccountLookupPort,
} from '../ports/out/publication-eligibility.port.js';
import {
  hasActiveFeaturedPlan,
  isWithinFreePublicationWindow,
  resolvePublicationEligibility,
} from '../../domain/services/publication-eligibility.policy.js';
import type { PublicationEligibility } from '../../domain/services/publication-eligibility.policy.js';

@Injectable()
export class GetDwellingPublicationEligibilityUseCase {
  constructor(
    @Inject(PUBLICATION_ACCOUNT_LOOKUP_PORT)
    private readonly publicationAccount: PublicationAccountLookupPort,
    @Inject(DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT)
    private readonly eligibilityRepository: DwellingPublicationEligibilityRepositoryPort,
  ) {}

  async execute(
    userId: string,
    referenceDate = new Date(),
  ): Promise<PublicationEligibility> {
    const account = await this.publicationAccount.getForPublication(
      userId,
      referenceDate,
    );
    let eligibleListingCount = 0;

    if (account.included !== null) {
      if (hasActiveFeaturedPlan(account, referenceDate)) {
        eligibleListingCount =
          await this.eligibilityRepository.countActiveFeaturedListings(
            userId,
            referenceDate,
          );
      } else if (isWithinFreePublicationWindow(account, referenceDate)) {
        if (account.startedAt) {
          eligibleListingCount =
            await this.eligibilityRepository.countListingsCreatedSince(
              userId,
              account.startedAt,
            );
        }
      }
    }

    return resolvePublicationEligibility(
      account,
      eligibleListingCount,
      referenceDate,
    );
  }
}
