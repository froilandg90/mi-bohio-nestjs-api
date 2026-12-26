import { describe, expect, it } from 'vitest';
import { User } from './user.entity.js';

describe('User subscription state', () => {
  const now = new Date('2026-12-23T00:00:00.000Z');

  it('creates an unverified user with a 30-day free plan', () => {
    const user = User.createUnverified({
      email: 'person@example.com',
      passwordHash: 'hash',
      now,
    });

    expect(user.isActive).toBe(false);
    expect(user.subscription).toMatchObject({
      plan: 'FREE',
      status: 'ACTIVE',
      startedAt: now,
      expiresAt: new Date('2027-01-22T00:00:00.000Z'),
      ads: [],
    });
  });

  it('updates only supplied non-empty profile fields', () => {
    const user = User.reconstitute({
      id: '66f000000000000000000005',
      email: 'person@example.com',
      name: 'Nombre anterior',
      surname: 'Apellido anterior',
      phone: '+5350000000',
      address: 'Dirección anterior',
      fcmTokens: [],
      subscription: {
        plan: 'FREE',
        status: 'ACTIVE',
        ads: [],
      },
    });

    const changes = user.updateProfile({
      name: '  Nombre nuevo  ',
      surname: '',
      phone: undefined,
      address: ' ',
    });

    expect(changes).toEqual({
      name: '  Nombre nuevo  ',
      address: ' ',
    });
    expect(user.name).toBe('  Nombre nuevo  ');
    expect(user.surname).toBe('Apellido anterior');
    expect(user.phone).toBe('+5350000000');
    expect(user.address).toBe(' ');
  });

  it('marks a user as active after verifying their email', () => {
    const user = User.createUnverified({
      email: 'person@example.com',
      passwordHash: 'hash',
      now,
    });

    user.verifyEmail();

    expect(user.isActive).toBe(true);
  });

  it('adds an FCM token only once and rejects empty tokens', () => {
    const user = User.createUnverified({
      email: 'person@example.com',
      passwordHash: 'hash',
      now,
    });

    expect(user.addFcmToken('device-token')).toBe(true);
    expect(user.addFcmToken('device-token')).toBe(false);
    expect(user.toPrimitives().fcmTokens).toEqual(['device-token']);
    expect(() => user.addFcmToken('')).toThrow(
      'El token de notificaciones es obligatorio',
    );
  });

  it('removes FCM tokens idempotently and rejects empty tokens', () => {
    const user = User.reconstitute({
      email: 'person@example.com',
      fcmTokens: ['device-token', 'other-token'],
      subscription: {
        plan: 'FREE',
        status: 'ACTIVE',
        ads: [],
      },
    });

    expect(user.removeFcmToken('device-token')).toBe(true);
    expect(user.removeFcmToken('device-token')).toBe(false);
    expect(user.toPrimitives().fcmTokens).toEqual(['other-token']);
    expect(() => user.removeFcmToken('')).toThrow(
      'El token de notificaciones es obligatorio',
    );
  });

  it('advances expired free subscription windows in 30-day periods', () => {
    const user = User.reconstitute({
      id: '66f000000000000000000001',
      email: 'person@example.com',
      isActive: true,
      createdAt: new Date('2026-09-01T00:00:00.000Z'),
      fcmTokens: [],
      subscription: {
        plan: 'FREE',
        status: 'ACTIVE',
        startedAt: new Date('2026-09-01T00:00:00.000Z'),
        expiresAt: new Date('2026-10-01T00:00:00.000Z'),
        ads: [],
      },
    });

    expect(user.refreshSubscriptionState(now)).toBe(true);
    expect(user.subscription.startedAt).toEqual(
      new Date('2026-11-30T00:00:00.000Z'),
    );
    expect(user.subscription.expiresAt).toEqual(
      new Date('2026-12-30T00:00:00.000Z'),
    );
  });

  it('downgrades an expired PAID plan to FREE while preserving subscription ads', () => {
    const user = User.reconstitute({
      id: '66f000000000000000000002',
      email: 'person@example.com',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'PAID',
        status: 'ACTIVE',
        startedAt: new Date('2026-09-01T00:00:00.000Z'),
        expiresAt: new Date('2026-10-01T00:00:00.000Z'),
        ads: [
          {
            _id: 'dwelling-1',
            price: 50,
            currency: 'CUP',
            startedAt: new Date('2026-09-01T00:00:00.000Z'),
            expiresAt: new Date('2027-01-01T00:00:00.000Z'),
          },
        ],
      },
    });

    expect(user.refreshSubscriptionState(now)).toBe(true);
    expect(user.subscription.plan).toBe('FREE');
    expect(user.subscription.ads).toHaveLength(1);
    expect(user.subscription.ads[0]?._id).toBe('dwelling-1');
  });

  it('renews an expired ADMIN plan for one UTC calendar month', () => {
    const user = User.reconstitute({
      id: '66f000000000000000000003',
      email: 'admin@example.com',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'ADMIN',
        status: 'ACTIVE',
        startedAt: new Date('2026-11-23T00:00:00.000Z'),
        expiresAt: new Date('2026-12-22T00:00:00.000Z'),
        ads: [],
      },
    });

    expect(user.refreshSubscriptionState(now)).toBe(true);
    expect(user.subscription.startedAt).toEqual(now);
    expect(user.subscription.expiresAt).toEqual(
      new Date('2027-01-23T00:00:00.000Z'),
    );
  });

  it('does not renew a canceled ADMIN subscription', () => {
    const user = User.reconstitute({
      id: '66f000000000000000000004',
      email: 'admin@example.com',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'ADMIN',
        status: 'CANCELED',
        startedAt: new Date('2026-11-23T00:00:00.000Z'),
        expiresAt: new Date('2026-12-22T00:00:00.000Z'),
        ads: [],
      },
    });

    expect(user.refreshSubscriptionState(now)).toBe(false);
    expect(user.subscription.status).toBe('CANCELED');
  });
});
