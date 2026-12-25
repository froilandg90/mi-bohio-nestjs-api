import type { UserSubscription } from '../../domain/entities/user.entity.js';

export interface UserSubscriptionOutput {
  plan: string;
  status: string;
  startedAt?: Date;
  expiresAt?: Date;
  ads: UserSubscription['ads'];
  capabilities: {
    publications: {
      included: number | null;
      unlimited: boolean;
      periodDays?: number;
      visibleWindowDays?: number;
    };
  };
  eligibleForPush: boolean;
}

export function projectUserSubscription(
  subscription: UserSubscription,
  publicationCapabilities: {
    included: number | null;
    periodDays?: number;
    visibleWindowDays?: number;
  },
  referenceDate: Date,
): UserSubscriptionOutput {
  const isFeaturedPlan = ['DESTACADO', 'PAID', 'ADMIN'].includes(
    subscription.plan,
  );
  const eligibleForPush =
    isFeaturedPlan &&
    subscription.status === 'ACTIVE' &&
    (!subscription.expiresAt ||
      subscription.expiresAt.getTime() >= referenceDate.getTime());

  return {
    plan: subscription.plan,
    status: subscription.status,
    startedAt: subscription.startedAt,
    expiresAt: subscription.expiresAt,
    ads: subscription.ads,
    capabilities: {
      publications: {
        ...publicationCapabilities,
        unlimited: publicationCapabilities.included === null,
      },
    },
    eligibleForPush,
  };
}
