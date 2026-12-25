import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { SignJWT } from 'jose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AUTH_EMAIL_SENDER_PORT } from '../src/modules/auth/application/ports/out/auth-email-sender.port.js';
import type { AuthEmailSenderPort } from '../src/modules/auth/application/ports/out/auth-email-sender.port.js';
import {
  VerificationTokenOrmEntity,
} from '../src/modules/auth/infrastructure/adapters/out/persistence/entities/verification-token.schema.js';
import {
  AppVersionPolicyOrmEntity,
} from '../src/modules/mobile-app-version/infrastructure/adapters/out/persistence/entities/app-version-policy.schema.js';
import {
  UserOrmEntity,
} from '../src/modules/users/infrastructure/adapters/out/persistence/entities/user.schema.js';
import {
  DwellingOrmEntity,
} from '../src/modules/dwellings/infrastructure/adapters/out/persistence/entities/dwelling.schema.js';
import { configureApp } from '../src/shared/infrastructure/http/configure-app.js';

describe('Startup, auth, account and public dwelling list HTTP contracts (e2e)', () => {
  const jwtSecret = 'legacy-compatible-test-secret';
  const originalEnvironment = {
    NODE_ENV: process.env.NODE_ENV,
    MONGODB_URI: process.env.MONGODB_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
  };
  const sentVerificationEmails: Array<{
    userId: string;
    email: string;
    otp: string;
  }> = [];
  const emailSender: AuthEmailSenderPort = {
    sendVerification: vi.fn(async (input) => {
      sentVerificationEmails.push(input);
    }),
  };

  let server: MongoMemoryServer;
  let app: INestApplication<App>;
  let userModel: Model<UserOrmEntity>;
  let dwellingModel: Model<DwellingOrmEntity>;
  let versionModel: Model<AppVersionPolicyOrmEntity>;
  let verificationTokenModel: Model<VerificationTokenOrmEntity>;
  let registeredUserId: string;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = server.getUri();
    process.env.JWT_SECRET = jwtSecret;
    process.env.RESEND_API_KEY = 'test-resend-key';
    process.env.CORS_ORIGINS = '';

    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AUTH_EMAIL_SENDER_PORT)
      .useValue(emailSender)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    userModel = app.get<Model<UserOrmEntity>>(
      getModelToken(UserOrmEntity.name),
    );
    dwellingModel = app.get<Model<DwellingOrmEntity>>(
      getModelToken(DwellingOrmEntity.name),
    );
    versionModel = app.get<Model<AppVersionPolicyOrmEntity>>(
      getModelToken(AppVersionPolicyOrmEntity.name),
    );
    verificationTokenModel = app.get<Model<VerificationTokenOrmEntity>>(
      getModelToken(VerificationTokenOrmEntity.name),
    );

    await versionModel.create({
      platform: 'ANDROID',
      enabled: true,
      latest: { version: '1.1.0', build: 10 },
      minimumSupported: { version: '1.0.0', build: 9 },
      updateUrl:
        'https://play.google.com/store/apps/details?id=org.mibohio.app',
      optionalMessage: 'Hay una actualización disponible.',
      requiredMessage: 'Actualiza para continuar.',
      updatedBy: {
        id: '66f000000000000000000099',
        name: 'Admin',
        email: 'admin@example.com',
      },
    });
    await app.get(getModelToken('CatalogPlanOrmEntity')).create({
      plan: 'FREE',
      capabilities: {
        publications: {
          included: 1,
        },
      },
    });
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await server?.stop();
    restoreEnvironment('NODE_ENV', originalEnvironment.NODE_ENV);
    restoreEnvironment('MONGODB_URI', originalEnvironment.MONGODB_URI);
    restoreEnvironment('JWT_SECRET', originalEnvironment.JWT_SECRET);
    restoreEnvironment('RESEND_API_KEY', originalEnvironment.RESEND_API_KEY);
    restoreEnvironment('CORS_ORIGINS', originalEnvironment.CORS_ORIGINS);
  });

  it('keeps the sample health route public', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('serves the OpenAPI contract to the mobile web client', async () => {
    const response = await request(app.getHttpServer())
      .get('/openapi.json')
      .set('Origin', 'https://app.mibohio.org')
      .expect(200)
      .expect('Access-Control-Allow-Origin', 'https://app.mibohio.org');

    expect(response.body.paths).toMatchObject({
      '/mobile/app-version': { get: expect.any(Object) },
      '/auth/verification': { get: expect.any(Object) },
      '/auth/register': { post: expect.any(Object) },
      '/auth/login': { post: expect.any(Object) },
      '/users/profile': { get: expect.any(Object) },
      '/dwellings/list': { get: expect.any(Object) },
    });
  });

  it('serves enabled, disabled and invalid mobile version policies compatibly', async () => {
    const absent = await request(app.getHttpServer())
      .get('/mobile/app-version?platform=ios')
      .expect(200)
      .expect('Cache-Control', 'no-store');
    expect(absent.body).toEqual({ platform: 'ios', enabled: false });

    await versionModel.create({
      platform: 'IOS',
      enabled: false,
    });
    const disabled = await request(app.getHttpServer())
      .get('/mobile/app-version?platform=ios')
      .expect(200)
      .expect('Cache-Control', 'no-store');
    expect(disabled.body).toEqual({ platform: 'ios', enabled: false });

    const enabled = await request(app.getHttpServer())
      .get('/mobile/app-version?platform=android')
      .expect(200)
      .expect('Cache-Control', 'no-store');
    expect(enabled.body).toMatchObject({
      platform: 'android',
      enabled: true,
      latest: { version: '1.1.0', build: 10 },
      minimumSupported: { version: '1.0.0', build: 9 },
      updateUrl:
        'https://play.google.com/store/apps/details?id=org.mibohio.app',
    });
    expect(enabled.body).not.toHaveProperty('updatedBy');
    expect(enabled.body).not.toHaveProperty('createdAt');

    const invalid = await request(app.getHttpServer())
      .get('/mobile/app-version?platform=windows')
      .expect(400);
    expect(invalid.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
    });
  });

  it('lists public dwellings with the mobile popular/recent filters and pagination', async () => {
    const now = new Date();
    const activeUntil = new Date(now.getTime() + 86_400_000);
    await dwellingModel.create([
      dwellingFixture({
        popular: true,
        publicationStatus: 'ACTIVE',
        activeUntil,
        details: [
          {
            place: 'Sala',
            amount: 1,
            external_id: 'mibohio/listing-image',
            url: 'https://images.example/listing-image.jpg',
          },
        ],
      }),
      dwellingFixture({
        popular: false,
        publicationStatus: 'ACTIVE',
        activeUntil,
      }),
      dwellingFixture({
        popular: false,
      }),
      dwellingFixture({
        popular: true,
        publicationStatus: 'INACTIVE',
      }),
      dwellingFixture({
        popular: true,
        publicationStatus: 'ACTIVE',
        activeUntil: new Date(now.getTime() - 1_000),
      }),
    ]);

    const popular = await request(app.getHttpServer())
      .get('/dwellings/list?page=1&limit=3&popular=true')
      .expect(200);
    expect(popular.body).toMatchObject({
      total: 1,
      totalPages: 1,
      currentPage: 1,
      data: [
        {
          location: { province: 'La Habana' },
          contact: { name: 'Contacto de prueba' },
          contacts: [{ name: 'Contacto de prueba', phones: ['+5350000000'] }],
          details: [
            {
              place: 'Sala',
              public_id: 'mibohio/listing-image',
            },
          ],
          listingType: 'venta',
          currency: 'CUP',
          popular: true,
          publicationStatus: 'ACTIVE',
        },
      ],
    });
    expect(popular.body.data[0].details[0]).not.toHaveProperty('external_id');

    const recent = await request(app.getHttpServer())
      .get('/dwellings/list?page=1&limit=2&recent=true')
      .expect(200);
    expect(recent.body).toMatchObject({
      total: 3,
      totalPages: 2,
      currentPage: 1,
    });

    const secondPage = await request(app.getHttpServer())
      .get('/dwellings/list?page=2&limit=2')
      .expect(200);
    expect(secondPage.body).toMatchObject({
      total: 3,
      totalPages: 2,
      currentPage: 2,
    });
    expect(secondPage.body.data).toHaveLength(1);

    const invalidPage = await request(app.getHttpServer())
      .get('/dwellings/list?page=0')
      .expect(400);
    expect(invalidPage.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
    });
  });

  it('registers with normalized email, an unverified session and an OTP email', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'Test.User@Example.com',
        password: '  pass phrase  ',
        isActive: true,
      })
      .expect(201);

    registeredUserId = response.body.id as string;
    expect(response.body).toMatchObject({
      id: expect.stringMatching(/^[\da-f]{24}$/i),
      email: 'test.user@example.com',
      access_token: expect.any(String),
      verified: false,
      message:
        'Usuario registrado. Revisa tu correo electrónico para verificar tu cuenta.',
    });
    expect(sentVerificationEmails).toHaveLength(1);
    expect(sentVerificationEmails[0]).toMatchObject({
      userId: registeredUserId,
      email: 'test.user@example.com',
      otp: expect.stringMatching(/^\d{6}$/),
    });

    const createdUser = await userModel.findById(registeredUserId).lean().exec();
    expect(createdUser?.isActive).toBe(false);
    expect(createdUser?.password).not.toBe('  pass phrase  ');
    expect(createdUser?.subscription).toMatchObject({
      plan: 'FREE',
      status: 'ACTIVE',
    });
    const verificationToken = await verificationTokenModel
      .findOne({ userId: registeredUserId })
      .lean()
      .exec();
    expect(verificationToken).not.toBeNull();
  });

  it('logs in case-insensitively and exposes unverified status only on allowed routes', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'TEST.USER@example.com',
        password: '  pass phrase  ',
      })
      .expect(200);
    expect(login.body).toMatchObject({
      id: registeredUserId,
      user_name: '',
      verified: false,
      access_token: expect.any(String),
    });

    const verification = await request(app.getHttpServer())
      .get('/auth/verification')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(200);
    expect(verification.body).toMatchObject({
      verified: false,
      otpExpiresAt: expect.any(String),
    });

    const blockedProfile = await request(app.getHttpServer())
      .get('/users/profile')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(403);
    expect(blockedProfile.body).toMatchObject({
      error: 'EmailNotVerified',
      statusCode: 403,
    });

    await request(app.getHttpServer()).get('/auth/verification').expect(401);
  });

  it('treats a legacy JWT without verified as verified and returns the profile contract', async () => {
    const legacyToken = await new SignJWT({
      email: 'test.user@example.com',
      username: '',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(registeredUserId)
      .setIssuedAt()
      .setExpirationTime('1d')
      .sign(new TextEncoder().encode(jwtSecret));

    const response = await request(app.getHttpServer())
      .get('/users/profile')
      .set('Authorization', `Bearer ${legacyToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      id: registeredUserId,
      email: 'test.user@example.com',
      isActive: false,
      subscription: {
        plan: 'FREE',
        status: 'ACTIVE',
        capabilities: {
          publications: {
            included: 1,
            unlimited: false,
            periodDays: 30,
            visibleWindowDays: 15,
          },
        },
        eligibleForPush: false,
      },
    });
    expect(response.body).not.toHaveProperty('password');
    expect(response.body).not.toHaveProperty('passwordHash');
  });

  it('rejects duplicate registrations and invalid credentials with compatible statuses', async () => {
    const duplicate = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'TEST.USER@example.com', password: 'another secret' })
      .expect(409);
    expect(duplicate.body).toMatchObject({
      statusCode: 409,
      message: 'Correo en uso',
    });

    const wrongPassword = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'test.user@example.com',
        password: 'incorrect password',
      })
      .expect(401);
    expect(wrongPassword.body).toMatchObject({
      statusCode: 401,
      message: 'Credenciales no válidas',
    });
  });
});

function dwellingFixture(
  overrides: Partial<DwellingOrmEntity>,
): Partial<DwellingOrmEntity> {
  return {
    location: {
      address: 'Calle 1',
      division: 'Centro',
      town: 'Playa',
      province: 'La Habana',
    },
    contact: { name: 'Contacto de prueba', phone: '+5350000000' },
    contacts: [
      { name: 'Contacto de prueba', phones: ['+5350000000'] },
    ],
    details: [],
    features: {
      category: 'casa',
      floor: 1,
      cesspool: false,
      meter: '110-220v',
      telephone: false,
      internet: false,
    },
    listingType: 'venta',
    user: {
      id: '66f000000000000000000099',
      name: 'Propietario',
      email: 'owner@example.com',
    },
    price: 25000,
    popular: false,
    likesCount: 0,
    viewsCount: 0,
    source: 'M’Bohio',
    link: '',
    ...overrides,
  };
}

function restoreEnvironment(
  name: string,
  value: string | undefined,
): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}
