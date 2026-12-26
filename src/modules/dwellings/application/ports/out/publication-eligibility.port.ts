import type { PublicationAccount } from '../../../domain/services/publication-eligibility.policy.js';

export const PUBLICATION_ACCOUNT_LOOKUP_PORT = Symbol(
  'PUBLICATION_ACCOUNT_LOOKUP_PORT',
);

export interface PublicationAccountLookupPort {
  getForPublication(
    userId: string,
    referenceDate: Date,
  ): Promise<PublicationAccount>;
}

export const DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT = Symbol(
  'DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT',
);

export interface DwellingPublicationEligibilityRepositoryPort {
  countActiveFeaturedListings(
    userId: string,
    referenceDate: Date,
    excludeDwellingId?: string,
  ): Promise<number>;
  countListingsCreatedSince(
    userId: string,
    startedAt: Date,
    excludeDwellingId?: string,
  ): Promise<number>;
}
