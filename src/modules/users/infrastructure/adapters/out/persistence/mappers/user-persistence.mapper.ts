import { Types } from 'mongoose';
import { User } from '../../../../../domain/entities/user.entity.js';
import type {
  SubscriptionAd,
  SubscriptionPlan,
  SubscriptionStatus,
  UserProps,
  UserProfileUpdate,
  UserSubscription,
} from '../../../../../domain/entities/user.entity.js';
import type { UserOrmEntity } from '../entities/user.schema.js';

type UserPersistenceRecord = UserOrmEntity & {
  _id: Types.ObjectId;
  createdAt?: Date;
  password: string;
  subscription?: Record<string, unknown>;
};

export class UserPersistenceMapper {
  static toDomain(row: UserPersistenceRecord): User {
    const subscription = row.subscription;
    const createdAt =
      row.createdAt ??
      (row._id instanceof Types.ObjectId ? row._id.getTimestamp() : undefined);

    return User.reconstitute({
      id: row._id.toString(),
      email: String(row.email),
      passwordHash: row.password,
      name: row.name,
      surname: row.surname,
      phone: row.phone,
      address: row.address,
      isActive: row.isActive,
      createdAt,
      fcmTokens: row.fcmTokens ?? [],
      subscription: subscription
        ? {
            plan: readString(subscription.plan, 'FREE') as SubscriptionPlan,
            status: readString(subscription.status, 'ACTIVE') as SubscriptionStatus,
            startedAt: asDate(subscription.startedAt) ??
              (subscription.plan === 'FREE' ? createdAt : undefined),
            expiresAt: asDate(subscription.expiresAt),
            ads: Array.isArray(subscription.ads)
              ? subscription.ads.map(mapAd)
              : [],
          }
        : createDefaultSubscription(createdAt),
    } satisfies UserProps);
  }

  static toPersistence(user: User): Record<string, unknown> {
    const props = user.toPrimitives();
    return {
      ...(props.name === undefined ? {} : { name: props.name }),
      ...(props.surname === undefined ? {} : { surname: props.surname }),
      ...(props.phone === undefined ? {} : { phone: props.phone }),
      ...(props.address === undefined ? {} : { address: props.address }),
      isActive: props.isActive,
      fcmTokens: props.fcmTokens,
      subscription: props.subscription,
    };
  }

  static profileUpdateToPersistence(
    changes: UserProfileUpdate,
  ): Record<string, unknown> {
    return { ...changes };
  }
}

function createDefaultSubscription(createdAt?: Date): UserSubscription {
  const start = createdAt ?? new Date();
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

function asDate(value: unknown): Date | undefined {
  if (value instanceof Date) {
    return new Date(value);
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsedDate = new Date(value);
    return Number.isNaN(parsedDate.getTime()) ? undefined : parsedDate;
  }
  return undefined;
}

function readString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function mapAd(value: unknown): SubscriptionAd {
  const row = value as Record<string, unknown>;
  return {
    _id: String(row._id),
    price: Number(row.price),
    currency: String(row.currency),
    startedAt: asDate(row.startedAt) ?? new Date(0),
    expiresAt: asDate(row.expiresAt) ?? new Date(0),
  };
}
