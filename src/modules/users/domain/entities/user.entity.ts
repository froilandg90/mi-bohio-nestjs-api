import { UserFcmTokenRequiredError } from '../errors/user.errors.js';

export type SubscriptionPlan = 'FREE' | 'DESTACADO' | 'PAID' | 'ADMIN';
export type SubscriptionStatus = 'ACTIVE' | 'INACTIVE' | 'CANCELED';

export interface SubscriptionAd {
  _id: string;
  price: number;
  currency: string;
  startedAt: Date;
  expiresAt: Date;
}

export interface UserSubscription {
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startedAt?: Date;
  expiresAt?: Date;
  ads: SubscriptionAd[];
}

export interface UserProps {
  id?: string;
  email: string;
  passwordHash?: string;
  name?: string;
  surname?: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
  createdAt?: Date;
  fcmTokens: string[];
  subscription: UserSubscription;
}

export type UserProfileUpdate = Partial<
  Pick<UserProps, 'name' | 'surname' | 'phone' | 'address'>
>;

export class User {
  private constructor(private props: UserProps) {}

  static createUnverified(input: {
    id?: string;
    email: string;
    passwordHash: string;
    now: Date;
  }): User {
    return new User({
      id: input.id,
      email: input.email,
      passwordHash: input.passwordHash,
      isActive: false,
      createdAt: new Date(input.now),
      fcmTokens: [],
      subscription: User.createFreeSubscription(input.now),
    });
  }

  static reconstitute(props: UserProps): User {
    return new User({
      ...props,
      createdAt: props.createdAt ? new Date(props.createdAt) : undefined,
      fcmTokens: [...props.fcmTokens],
      subscription: User.copySubscription(props.subscription),
    });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string | undefined {
    return this.props.passwordHash;
  }

  get name(): string | undefined {
    return this.props.name;
  }

  get surname(): string | undefined {
    return this.props.surname;
  }

  get phone(): string | undefined {
    return this.props.phone;
  }

  get address(): string | undefined {
    return this.props.address;
  }

  get isActive(): boolean | undefined {
    return this.props.isActive;
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt ? new Date(this.props.createdAt) : undefined;
  }

  get subscription(): UserSubscription {
    return User.copySubscription(this.props.subscription);
  }

  addFcmToken(token: string): boolean {
    if (token.length === 0) {
      throw new UserFcmTokenRequiredError();
    }

    if (this.props.fcmTokens.includes(token)) {
      return false;
    }

    this.props.fcmTokens.push(token);
    return true;
  }

  removeFcmToken(token: string): boolean {
    if (token.length === 0) {
      throw new UserFcmTokenRequiredError();
    }

    const remainingTokens = this.props.fcmTokens.filter(
      (storedToken) => storedToken !== token,
    );
    const removed = remainingTokens.length !== this.props.fcmTokens.length;
    this.props.fcmTokens = remainingTokens;
    return removed;
  }

  updateProfile(input: UserProfileUpdate): UserProfileUpdate {
    const changes: UserProfileUpdate = {};
    for (const field of ['name', 'surname', 'phone', 'address'] as const) {
      const value = input[field];
      if (value !== undefined && value !== '') {
        changes[field] = value;
      }
    }

    Object.assign(this.props, changes);
    return changes;
  }

  changePasswordHash(passwordHash: string): void {
    this.props.passwordHash = passwordHash;
  }

  verifyEmail(): void {
    this.props.isActive = true;
  }

  refreshSubscriptionState(referenceDate: Date = new Date()): boolean {
    if (this.renewAdminPlanIfExpired(referenceDate)) {
      return true;
    }

    if (this.props.subscription.status === 'CANCELED') {
      return false;
    }

    if (this.props.subscription.plan === 'FREE') {
      const startedAt =
        this.props.subscription.startedAt ?? this.props.createdAt;
      if (!startedAt || !this.props.subscription.expiresAt) {
        this.assignFreePlan(startedAt ?? referenceDate, referenceDate);
        return true;
      }

      if (this.props.subscription.expiresAt.getTime() < referenceDate.getTime()) {
        this.assignFreePlan(
          this.currentFreePeriodStart(startedAt, referenceDate),
          referenceDate,
        );
        return true;
      }

      return false;
    }

    if (
      this.props.subscription.status === 'ACTIVE' &&
      this.props.subscription.expiresAt &&
      this.props.subscription.expiresAt.getTime() < referenceDate.getTime()
    ) {
      this.assignFreePlan(
        this.currentFreePeriodStart(
          this.props.subscription.expiresAt,
          referenceDate,
        ),
        referenceDate,
      );
      return true;
    }

    return false;
  }

  toPrimitives(): UserProps {
    return {
      ...this.props,
      createdAt: this.props.createdAt
        ? new Date(this.props.createdAt)
        : undefined,
      fcmTokens: [...this.props.fcmTokens],
      subscription: User.copySubscription(this.props.subscription),
    };
  }

  private assignFreePlan(startedAt: Date, referenceDate: Date): void {
    const freeStartedAt = this.currentFreePeriodStart(
      startedAt,
      referenceDate,
    );
    this.props.subscription = {
      plan: 'FREE',
      status: 'ACTIVE',
      startedAt: freeStartedAt,
      expiresAt: this.addDays(freeStartedAt, 30),
      ads: this.props.subscription.ads ?? [],
    };
  }

  private renewAdminPlanIfExpired(referenceDate: Date): boolean {
    const subscription = this.props.subscription;
    if (
      subscription.plan !== 'ADMIN' ||
      subscription.status === 'CANCELED'
    ) {
      return false;
    }

    if (
      subscription.status === 'ACTIVE' &&
      subscription.expiresAt &&
      subscription.expiresAt.getTime() >= referenceDate.getTime()
    ) {
      return false;
    }

    const expiresAt = new Date(referenceDate);
    expiresAt.setUTCMonth(expiresAt.getUTCMonth() + 1);
    this.props.subscription = {
      ...subscription,
      status: 'ACTIVE',
      startedAt: new Date(referenceDate),
      expiresAt,
      ads: subscription.ads ?? [],
    };
    return true;
  }

  private currentFreePeriodStart(anchor: Date, referenceDate: Date): Date {
    const result = new Date(anchor);
    while (
      this.addDays(result, 30).getTime() < referenceDate.getTime()
    ) {
      result.setUTCDate(result.getUTCDate() + 30);
    }
    return result;
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
  }

  private static createFreeSubscription(startedAt: Date): UserSubscription {
    const start = new Date(startedAt);
    const expiresAt = new Date(start);
    expiresAt.setUTCDate(expiresAt.getUTCDate() + 30);
    return {
      plan: 'FREE',
      status: 'ACTIVE',
      startedAt: start,
      expiresAt,
      ads: [],
    };
  }

  private static copySubscription(
    subscription: UserSubscription,
  ): UserSubscription {
    return {
      ...subscription,
      startedAt: subscription.startedAt
        ? new Date(subscription.startedAt)
        : undefined,
      expiresAt: subscription.expiresAt
        ? new Date(subscription.expiresAt)
        : undefined,
      ads: (subscription.ads ?? []).map((ad) => ({
        ...ad,
        startedAt: new Date(ad.startedAt),
        expiresAt: new Date(ad.expiresAt),
      })),
    };
  }
}
