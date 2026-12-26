import { Inject, Injectable } from '@nestjs/common';
import {
  hasActiveFeaturedPlan,
  isWithinFreePublicationWindow,
  resolvePublicationEligibility,
} from '../../domain/services/publication-eligibility.policy.js';
import { DwellingForbiddenError, DwellingNotFoundError, InvalidDwellingDataError } from '../../domain/errors/dwelling.errors.js';
import type { DwellingListing } from '../../domain/entities/dwelling-listing.entity.js';
import { DWELLING_MUTATION_REPOSITORY_PORT } from '../ports/out/dwelling-mutation-repository.port.js';
import type { DwellingMutationRepositoryPort } from '../ports/out/dwelling-mutation-repository.port.js';
import {
  DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT,
  PUBLICATION_ACCOUNT_LOOKUP_PORT,
} from '../ports/out/publication-eligibility.port.js';
import type {
  DwellingPublicationEligibilityRepositoryPort,
  PublicationAccountLookupPort,
} from '../ports/out/publication-eligibility.port.js';

@Injectable()
export class ActivateDwellingUseCase {
  constructor(
    @Inject(DWELLING_MUTATION_REPOSITORY_PORT)
    private readonly dwellingRepository: DwellingMutationRepositoryPort,
    @Inject(PUBLICATION_ACCOUNT_LOOKUP_PORT)
    private readonly publicationAccount: PublicationAccountLookupPort,
    @Inject(DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT)
    private readonly eligibilityRepository: DwellingPublicationEligibilityRepositoryPort,
  ) {}

  async execute(input: {
    dwellingId: string;
    userId: string;
    referenceDate?: Date;
  }): Promise<DwellingListing> {
    const current = await this.dwellingRepository.findById(input.dwellingId);
    if (!current) {
      throw new DwellingNotFoundError(input.dwellingId);
    }
    if (current.toPrimitives().user.id !== input.userId) {
      throw new DwellingForbiddenError();
    }

    const now = input.referenceDate ?? new Date();
    const account = await this.publicationAccount.getForPublication(
      input.userId,
      now,
    );
    let eligibleListingCount = 0;
    if (account.included !== null) {
      if (hasActiveFeaturedPlan(account, now)) {
        eligibleListingCount =
          await this.eligibilityRepository.countActiveFeaturedListings(
            input.userId,
            now,
            input.dwellingId,
          );
      } else if (
        isWithinFreePublicationWindow(account, now) &&
        account.startedAt
      ) {
        eligibleListingCount =
          await this.eligibilityRepository.countListingsCreatedSince(
            input.userId,
            account.startedAt,
            input.dwellingId,
          );
      }
    }

    const eligibility = resolvePublicationEligibility(
      account,
      eligibleListingCount,
      now,
    );
    if (!eligibility.covered) {
      throw new InvalidDwellingDataError(
        'El plan vigente no permite activar este anuncio',
      );
    }

    const featured = hasActiveFeaturedPlan(account, now);
    const activeUntil = featured
      ? account.expiresAt
      : freePublicationEnd(account);
    const updated = await this.dwellingRepository.updateOwned(
      input.dwellingId,
      input.userId,
      {
        publicationStatus: 'ACTIVE',
        publicationSource: featured ? 'FEATURED_PLAN' : 'FREE',
        activatedAt: now,
        activeUntil: activeUntil ?? null,
        addonPrice: null,
        addonCurrency: null,
      },
    );
    if (!updated) {
      throw new DwellingNotFoundError(input.dwellingId);
    }
    return updated;
  }
}

function freePublicationEnd(account: {
  startedAt?: Date;
  expiresAt?: Date;
  freePublicationWindowDays: number;
}): Date | undefined {
  if (!account.startedAt) {
    return undefined;
  }
  const end = new Date(account.startedAt);
  end.setUTCDate(end.getUTCDate() + account.freePublicationWindowDays);
  return account.expiresAt && account.expiresAt.getTime() < end.getTime()
    ? account.expiresAt
    : end;
}
