import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DwellingPublicationEligibilityRepositoryPort,
  PublicationAccountLookupPort,
} from '../ports/out/publication-eligibility.port.js';
import { GetDwellingPublicationEligibilityUseCase } from './get-dwelling-publication-eligibility.use-case.js';

describe('GetDwellingPublicationEligibilityUseCase', () => {
  const getForPublication =
    vi.fn<PublicationAccountLookupPort['getForPublication']>();
  const countActiveFeaturedListings =
    vi.fn<
      DwellingPublicationEligibilityRepositoryPort['countActiveFeaturedListings']
    >();
  const countListingsCreatedSince =
    vi.fn<
      DwellingPublicationEligibilityRepositoryPort['countListingsCreatedSince']
    >();
  const publicationAccount: PublicationAccountLookupPort = { getForPublication };
  const repository: DwellingPublicationEligibilityRepositoryPort = {
    countActiveFeaturedListings,
    countListingsCreatedSince,
  };
  const now = new Date('2026-12-25T12:00:00.000Z');
  let useCase: GetDwellingPublicationEligibilityUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new GetDwellingPublicationEligibilityUseCase(
      publicationAccount,
      repository,
    );
  });

  it('counts this period’s dwellings for a free account and returns eligibility', async () => {
    const startedAt = new Date('2026-12-20T12:00:00.000Z');
    getForPublication.mockResolvedValue({
      plan: 'FREE',
      status: 'ACTIVE',
      startedAt,
      expiresAt: new Date('2027-01-19T12:00:00.000Z'),
      included: 1,
      freePublicationWindowDays: 15,
    });
    countListingsCreatedSince.mockResolvedValue(0);

    await expect(useCase.execute('user-1', now)).resolves.toMatchObject({
      covered: true,
      reason: null,
      included: 1,
      addonPrice: null,
    });
    expect(getForPublication).toHaveBeenCalledWith('user-1', now);
    expect(countListingsCreatedSince).toHaveBeenCalledWith(
      'user-1',
      startedAt,
    );
    expect(countActiveFeaturedListings).not.toHaveBeenCalled();
  });

  it('counts only active featured-plan dwellings for a current paid account', async () => {
    getForPublication.mockResolvedValue({
      plan: 'PAID',
      status: 'ACTIVE',
      startedAt: new Date('2026-12-20T12:00:00.000Z'),
      expiresAt: new Date('2027-01-19T12:00:00.000Z'),
      included: 1,
      freePublicationWindowDays: 15,
    });
    countActiveFeaturedListings.mockResolvedValue(1);

    await expect(useCase.execute('user-2', now)).resolves.toMatchObject({
      covered: false,
      reason: 'PLAN_LIMIT_REACHED',
      addonPrice: 50,
      addonCurrency: 'CUP',
    });
    expect(countActiveFeaturedListings).toHaveBeenCalledWith('user-2', now);
    expect(countListingsCreatedSince).not.toHaveBeenCalled();
  });

  it('does not count dwellings once the free publication window has closed', async () => {
    getForPublication.mockResolvedValue({
      plan: 'FREE',
      status: 'ACTIVE',
      startedAt: new Date('2026-12-01T12:00:00.000Z'),
      expiresAt: new Date('2026-12-31T12:00:00.000Z'),
      included: 1,
      freePublicationWindowDays: 15,
    });

    await expect(useCase.execute('user-3', now)).resolves.toMatchObject({
      covered: false,
      reason: 'FREE_COVERAGE_UNAVAILABLE',
      addonPrice: 50,
      addonCurrency: 'CUP',
    });
    expect(countListingsCreatedSince).not.toHaveBeenCalled();
    expect(countActiveFeaturedListings).not.toHaveBeenCalled();
  });

  it('does not query counts for an unlimited active featured plan', async () => {
    getForPublication.mockResolvedValue({
      plan: 'ADMIN',
      status: 'ACTIVE',
      included: null,
      freePublicationWindowDays: 15,
    });

    await expect(useCase.execute('user-4', now)).resolves.toMatchObject({
      covered: true,
      reason: null,
      included: null,
      unlimited: true,
    });
    expect(countActiveFeaturedListings).not.toHaveBeenCalled();
    expect(countListingsCreatedSince).not.toHaveBeenCalled();
  });
});
