import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  AppVersionPolicyOrmEntity,
  AppVersionPolicySchema,
} from '../src/modules/mobile-app-version/infrastructure/adapters/out/persistence/entities/app-version-policy.schema.js';
import { MongooseAppVersionPolicyRepositoryAdapter } from '../src/modules/mobile-app-version/infrastructure/adapters/out/persistence/mongoose-app-version-policy-repository.adapter.js';
import {
  UserOrmEntity,
  UserSchema,
} from '../src/modules/users/infrastructure/adapters/out/persistence/entities/user.schema.js';
import { MongooseUserRepositoryAdapter } from '../src/modules/users/infrastructure/adapters/out/persistence/mongoose-user-repository.adapter.js';
import {
  VerificationTokenOrmEntity,
  VerificationTokenSchema,
} from '../src/modules/auth/infrastructure/adapters/out/persistence/entities/verification-token.schema.js';
import { MongooseVerificationTokenRepositoryAdapter } from '../src/modules/auth/infrastructure/adapters/out/persistence/mongoose-verification-token-repository.adapter.js';
import { VerificationToken } from '../src/modules/auth/domain/entities/verification-token.entity.js';

describe('MongoDB persistence adapters (integration)', () => {
  let server: MongoMemoryServer;
  let connection: mongoose.Connection;
  let versionRepository: MongooseAppVersionPolicyRepositoryAdapter;
  let userRepository: MongooseUserRepositoryAdapter;
  let verificationTokenRepository: MongooseVerificationTokenRepositoryAdapter;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    connection = await mongoose.createConnection(server.getUri()).asPromise();

    const appVersionModel = connection.model(
      AppVersionPolicyOrmEntity.name,
      AppVersionPolicySchema,
    );
    const userModel = connection.model(UserOrmEntity.name, UserSchema);
    const verificationTokenModel = connection.model(
      VerificationTokenOrmEntity.name,
      VerificationTokenSchema,
    );

    versionRepository = new MongooseAppVersionPolicyRepositoryAdapter(
      appVersionModel,
    );
    userRepository = new MongooseUserRepositoryAdapter(userModel);
    verificationTokenRepository =
      new MongooseVerificationTokenRepositoryAdapter(
        verificationTokenModel,
      );
  }, 120_000);

  afterAll(async () => {
    await connection?.close();
    await server?.stop();
  });

  it('maps app-version documents from the existing collection', async () => {
    const model = connection.model(AppVersionPolicyOrmEntity.name);
    await model.create({
      platform: 'IOS',
      enabled: false,
    });

    const result = await versionRepository.findByPlatform('IOS');

    expect(result?.toPrimitives()).toMatchObject({
      platform: 'IOS',
      enabled: false,
    });
  });

  it('normalizes case-insensitive email lookup and stores free subscriptions', async () => {
    const created = await userRepository.createUnverified({
      email: 'person@example.com',
      passwordHash: 'bcrypt-hash',
      now: new Date('2026-12-23T00:00:00.000Z'),
    });

    const found = await userRepository.findByEmail('PERSON@example.com');

    expect(created.id).toMatch(/^[\da-f]{24}$/i);
    expect(found?.passwordHash).toBe('bcrypt-hash');
    expect(found?.subscription.plan).toBe('FREE');
    expect(found?.isActive).toBe(false);
  });

  it('stores verification token userId as ObjectId and replaces prior tokens', async () => {
    const userId = new Types.ObjectId().toString();
    const firstToken = VerificationToken.create({
      userId,
      token: '012345',
      expiresAt: new Date('2026-12-23T00:15:00.000Z'),
    });
    const secondToken = VerificationToken.create({
      userId,
      token: '987654',
      expiresAt: new Date('2026-12-23T00:30:00.000Z'),
    });

    await verificationTokenRepository.replaceForUser(userId, firstToken);
    await verificationTokenRepository.replaceForUser(userId, secondToken);

    const found = await verificationTokenRepository.findByUserId(userId);
    const raw = await connection
      .collection('verificationtokens')
      .findOne({ userId: new Types.ObjectId(userId) });

    expect(found?.token).toBe('987654');
    expect(raw?.userId).toBeInstanceOf(Types.ObjectId);
  });
});
