export interface PublicationAccount {
  plan: string;
  status: string;
  startedAt?: Date;
  expiresAt?: Date;
  included: number | null;
  freePublicationWindowDays: number;
}

export interface PublicationEligibility {
  covered: boolean;
  reason: 'PLAN_LIMIT_REACHED' | 'FREE_COVERAGE_UNAVAILABLE' | null;
  included: number | null;
  unlimited: boolean;
  addonPrice: number | null;
  addonCurrency: string | null;
}

const FEATURED_PLANS = new Set(['DESTACADO', 'PAID', 'ADMIN']);
const ADDON_PRICE = 50;
const ADDON_CURRENCY = 'CUP';

export function hasActiveFeaturedPlan(
  account: PublicationAccount,
  referenceDate: Date,
): boolean {
  return (
    FEATURED_PLANS.has(account.plan) &&
    account.status === 'ACTIVE' &&
    (!account.expiresAt ||
      account.expiresAt.getTime() >= referenceDate.getTime())
  );
}

export function isWithinFreePublicationWindow(
  account: PublicationAccount,
  referenceDate: Date,
): boolean {
  if (!account.startedAt) {
    return false;
  }

  const windowEnd = new Date(account.startedAt);
  windowEnd.setUTCDate(
    windowEnd.getUTCDate() + account.freePublicationWindowDays,
  );
  const end =
    account.expiresAt && account.expiresAt.getTime() < windowEnd.getTime()
      ? account.expiresAt
      : windowEnd;

  return (
    referenceDate.getTime() >= account.startedAt.getTime() &&
    referenceDate.getTime() < end.getTime()
  );
}

export function resolvePublicationEligibility(
  account: PublicationAccount,
  eligibleListingCount: number,
  referenceDate: Date,
): PublicationEligibility {
  const featuredPlanActive = hasActiveFeaturedPlan(account, referenceDate);
  const freeWindowOpen = isWithinFreePublicationWindow(
    account,
    referenceDate,
  );
  const covered = featuredPlanActive
    ? account.included === null || eligibleListingCount < account.included
    : freeWindowOpen &&
      (account.included === null || eligibleListingCount < account.included);

  return {
    covered,
    reason: covered
      ? null
      : featuredPlanActive
        ? 'PLAN_LIMIT_REACHED'
        : 'FREE_COVERAGE_UNAVAILABLE',
    included: account.included,
    unlimited: account.included === null,
    addonPrice: covered ? null : ADDON_PRICE,
    addonCurrency: covered ? null : ADDON_CURRENCY,
  };
}
