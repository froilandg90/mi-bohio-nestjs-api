import { describe, expect, it } from 'vitest';
import type { PublicationAccount } from './publication-eligibility.policy.js';
import {
  hasActiveFeaturedPlan,
  isWithinFreePublicationWindow,
  resolvePublicationEligibility,
} from './publication-eligibility.policy.js';

describe('publication eligibility policy', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');
  const freeAccount: PublicationAccount = {
    plan: 'FREE',
    status: 'ACTIVE',
    startedAt: new Date('2026-12-20T12:00:00.000Z'),
    expiresAt: new Date('2027-01-19T12:00:00.000Z'),
    included: 1,
    freePublicationWindowDays: 15,
  };

  it('covers an included free publication within the configured window', () => {
    expect(resolvePublicationEligibility(freeAccount, 0, now)).toEqual({
      covered: true,
      reason: null,
      included: 1,
      unlimited: false,
      addonPrice: null,
      addonCurrency: null,
    });
  });

  it('returns the free coverage reason and add-on price after the included limit', () => {
    expect(resolvePublicationEligibility(freeAccount, 1, now)).toEqual({
      covered: false,
      reason: 'FREE_COVERAGE_UNAVAILABLE',
      included: 1,
      unlimited: false,
      addonPrice: 50,
      addonCurrency: 'CUP',
    });
  });

  it('uses the featured-plan reason when its included limit is reached', () => {
    const paidAccount: PublicationAccount = {
      ...freeAccount,
      plan: 'PAID',
      expiresAt: new Date('2027-01-25T12:00:00.000Z'),
    };

    expect(hasActiveFeaturedPlan(paidAccount, now)).toBe(true);
    expect(resolvePublicationEligibility(paidAccount, 1, now)).toMatchObject({
      covered: false,
      reason: 'PLAN_LIMIT_REACHED',
      addonPrice: 50,
      addonCurrency: 'CUP',
    });
  });

  it('treats a null allowance as unlimited but still requires an open free window', () => {
    const unlimited = { ...freeAccount, included: null };
    expect(resolvePublicationEligibility(unlimited, 500, now).covered).toBe(
      true,
    );
    expect(
      resolvePublicationEligibility(
        { ...unlimited, startedAt: new Date('2026-12-01T00:00:00.000Z') },
        0,
        now,
      ).covered,
    ).toBe(false);
  });

  it('uses an exclusive free-window end and an inclusive subscription expiry', () => {
    expect(
      isWithinFreePublicationWindow(
        {
          ...freeAccount,
          startedAt: new Date('2026-12-10T12:00:00.000Z'),
          expiresAt: undefined,
        },
        new Date('2026-12-25T12:00:00.000Z'),
      ),
    ).toBe(false);
    expect(
      hasActiveFeaturedPlan(
        {
          ...freeAccount,
          plan: 'ADMIN',
          expiresAt: now,
        },
        now,
      ),
    ).toBe(true);
  });
});
