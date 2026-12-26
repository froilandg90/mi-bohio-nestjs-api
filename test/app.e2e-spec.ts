import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Types, type Connection, type Model } from 'mongoose';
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
  PasswordResetTokenOrmEntity,
} from '../src/modules/auth/infrastructure/adapters/out/persistence/entities/password-reset-token.schema.js';
import {
  AppVersionPolicyOrmEntity,
} from '../src/modules/mobile-app-version/infrastructure/adapters/out/persistence/entities/app-version-policy.schema.js';
import {
  UserOrmEntity,
} from '../src/modules/users/infrastructure/adapters/out/persistence/entities/user.schema.js';
import {
  DwellingOrmEntity,
} from '../src/modules/dwellings/infrastructure/adapters/out/persistence/entities/dwelling.schema.js';
import {
  DwellingLikeOrmEntity,
} from '../src/modules/dwellings/infrastructure/adapters/out/persistence/entities/dwelling-like.schema.js';
import {
  DwellingViewOrmEntity,
} from '../src/modules/dwellings/infrastructure/adapters/out/persistence/entities/dwelling-view.schema.js';
import {
  DwellingReportOrmEntity,
} from '../src/modules/dwellings/infrastructure/adapters/out/persistence/entities/dwelling-report.schema.js';
import {
  CatalogPlanOrmEntity,
} from '../src/modules/catalog/infrastructure/adapters/out/persistence/entities/catalog-plan.schema.js';
import {
  CatalogCurrencyOrmEntity,
} from '../src/modules/catalog/infrastructure/adapters/out/persistence/entities/catalog-currency.schema.js';
import {
  CatalogLocationOrmEntity,
} from '../src/modules/catalog/infrastructure/adapters/out/persistence/entities/catalog-location.schema.js';
import {
  CatalogRoofOptionOrmEntity,
} from '../src/modules/catalog/infrastructure/adapters/out/persistence/entities/catalog-roof-option.schema.js';
import {
  NotificationDeliveryOrmEntity,
} from '../src/modules/notifications/infrastructure/adapters/out/persistence/entities/notification-delivery.schema.js';
import {
  SearchPreferenceOrmEntity,
} from '../src/modules/notifications/infrastructure/adapters/out/persistence/entities/search-preference.schema.js';
import {
  CreditAccountOrmEntity,
} from '../src/modules/credits/infrastructure/adapters/out/persistence/entities/credit-account.schema.js';
import {
  DWELLING_IMAGE_STORAGE_PORT,
} from '../src/modules/dwellings/application/ports/out/dwelling-account-deletion.port.js';
import {
  DWELLING_IMAGE_UPLOAD_PORT,
} from '../src/modules/dwellings/application/ports/out/dwelling-creation.port.js';
import { configureApp } from '../src/shared/infrastructure/http/configure-app.js';

describe('Startup, auth, account and public dwelling list HTTP contracts (e2e)', () => {
  const jwtSecret = 'legacy-compatible-test-secret';
  const originalEnvironment = {
    NODE_ENV: process.env.NODE_ENV,
    MONGODB_URI: process.env.MONGODB_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
    FREE_PLAN_PUBLICATION_WINDOW_DAYS:
      process.env.FREE_PLAN_PUBLICATION_WINDOW_DAYS,
  };
  const sentVerificationEmails: Array<{
    userId: string;
    email: string;
    otp: string;
  }> = [];
  const sentPasswordResetEmails: Array<{
    userId: string;
    email: string;
    token: string;
  }> = [];
  const emailSender: AuthEmailSenderPort = {
    sendVerification: vi.fn(async (input) => {
      sentVerificationEmails.push(input);
    }),
    sendPasswordReset: vi.fn(async (input) => {
      sentPasswordResetEmails.push(input);
    }),
  };
  const imageStorage = {
    deleteImage: vi.fn(async (_publicId: string) => {}),
  };
  const imageUploader = {
    uploadImage: vi.fn(async (_image: unknown) => ({
      url: 'https://images.example/home.jpg',
      publicId: 'vivienda360/test-home',
    })),
  };

  let server: MongoMemoryServer;
  let app: INestApplication<App>;
  let userModel: Model<UserOrmEntity>;
  let dwellingModel: Model<DwellingOrmEntity>;
  let dwellingLikeModel: Model<DwellingLikeOrmEntity>;
  let dwellingViewModel: Model<DwellingViewOrmEntity>;
  let dwellingReportModel: Model<DwellingReportOrmEntity>;
  let notificationDeliveryModel: Model<NotificationDeliveryOrmEntity>;
  let searchPreferenceModel: Model<SearchPreferenceOrmEntity>;
  let catalogPlanModel: Model<CatalogPlanOrmEntity>;
  let catalogCurrencyModel: Model<CatalogCurrencyOrmEntity>;
  let catalogLocationModel: Model<CatalogLocationOrmEntity>;
  let catalogRoofOptionModel: Model<CatalogRoofOptionOrmEntity>;
  let versionModel: Model<AppVersionPolicyOrmEntity>;
  let verificationTokenModel: Model<VerificationTokenOrmEntity>;
  let passwordResetTokenModel: Model<PasswordResetTokenOrmEntity>;
  let creditAccountModel: Model<CreditAccountOrmEntity>;
  let connection: Connection;
  let registeredUserId: string;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = server.getUri();
    process.env.JWT_SECRET = jwtSecret;
    process.env.RESEND_API_KEY = 'test-resend-key';
    process.env.CORS_ORIGINS = '';
    process.env.FREE_PLAN_PUBLICATION_WINDOW_DAYS = '15';

    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AUTH_EMAIL_SENDER_PORT)
      .useValue(emailSender)
      .overrideProvider(DWELLING_IMAGE_STORAGE_PORT)
      .useValue(imageStorage)
      .overrideProvider(DWELLING_IMAGE_UPLOAD_PORT)
      .useValue(imageUploader)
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
    dwellingLikeModel = app.get<Model<DwellingLikeOrmEntity>>(
      getModelToken(DwellingLikeOrmEntity.name),
    );
    dwellingViewModel = app.get<Model<DwellingViewOrmEntity>>(
      getModelToken(DwellingViewOrmEntity.name),
    );
    dwellingReportModel = app.get<Model<DwellingReportOrmEntity>>(
      getModelToken(DwellingReportOrmEntity.name),
    );
    await dwellingLikeModel.collection.createIndex(
      { dwellingId: 1, userId: 1 },
      { unique: true, name: 'uniq_dwellinglikes_dwellingId_userId' },
    );
    await dwellingViewModel.collection.createIndex(
      { dwellingId: 1, userId: 1 },
      { unique: true, name: 'uniq_dwellingviews_dwellingId_userId' },
    );
    notificationDeliveryModel = app.get<Model<NotificationDeliveryOrmEntity>>(
      getModelToken(NotificationDeliveryOrmEntity.name),
    );
    searchPreferenceModel = app.get<Model<SearchPreferenceOrmEntity>>(
      getModelToken(SearchPreferenceOrmEntity.name),
    );
    catalogPlanModel = app.get<Model<CatalogPlanOrmEntity>>(
      getModelToken(CatalogPlanOrmEntity.name),
    );
    catalogCurrencyModel = app.get<Model<CatalogCurrencyOrmEntity>>(
      getModelToken(CatalogCurrencyOrmEntity.name),
    );
    catalogLocationModel = app.get<Model<CatalogLocationOrmEntity>>(
      getModelToken(CatalogLocationOrmEntity.name),
    );
    catalogRoofOptionModel = app.get<Model<CatalogRoofOptionOrmEntity>>(
      getModelToken(CatalogRoofOptionOrmEntity.name),
    );
    versionModel = app.get<Model<AppVersionPolicyOrmEntity>>(
      getModelToken(AppVersionPolicyOrmEntity.name),
    );
    verificationTokenModel = app.get<Model<VerificationTokenOrmEntity>>(
      getModelToken(VerificationTokenOrmEntity.name),
    );
    passwordResetTokenModel = app.get<Model<PasswordResetTokenOrmEntity>>(
      getModelToken(PasswordResetTokenOrmEntity.name),
    );
    creditAccountModel = app.get<Model<CreditAccountOrmEntity>>(
      getModelToken(CreditAccountOrmEntity.name),
    );
    connection = app.get<Connection>(getConnectionToken());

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
    await catalogPlanModel.create({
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
    restoreEnvironment(
      'FREE_PLAN_PUBLICATION_WINDOW_DAYS',
      originalEnvironment.FREE_PLAN_PUBLICATION_WINDOW_DAYS,
    );
  });

  it('keeps the sample health route public', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('serves liveness without a database dependency and readiness with a Mongo ping', async () => {
    const healthyReadiness = await request(app.getHttpServer())
      .get('/ready')
      .expect(200);
    expect(healthyReadiness.body).toMatchObject({
      status: 'ok',
      info: { database: { status: 'up' } },
    });

    const mongoCommand = vi
      .spyOn(connection.db!, 'command')
      .mockRejectedValue(new Error('MongoDB unavailable'));
    try {
      await request(app.getHttpServer())
        .get('/health')
        .expect(200)
        .expect({ status: 'ok' });

      const failedReadiness = await request(app.getHttpServer())
        .get('/ready')
        .expect(503);
      expect(failedReadiness.body).toMatchObject({
        status: 'error',
        error: { database: { status: 'down' } },
      });
    } finally {
      mongoCommand.mockRestore();
    }
  });

  it('serves the OpenAPI contract to the mobile web client', async () => {
    const response = await request(app.getHttpServer())
      .get('/openapi.json')
      .set('Origin', 'https://app.mibohio.org')
      .expect(200)
      .expect('Access-Control-Allow-Origin', 'https://app.mibohio.org');

    expect(response.body.paths).toMatchObject({
      '/mobile/app-version': { get: expect.any(Object) },
      '/health': { get: expect.any(Object) },
      '/ready': { get: expect.any(Object) },
      '/auth/verification': { get: expect.any(Object) },
      '/auth/register': { post: expect.any(Object) },
      '/auth/login': { post: expect.any(Object) },
      '/catalog/currencies': { get: expect.any(Object) },
      '/catalog/locations': { get: expect.any(Object) },
      '/catalog/plans': { get: expect.any(Object) },
      '/catalog/roof-options': { get: expect.any(Object) },
      '/dwellings/my-dwellings': { get: expect.any(Object) },
      '/dwellings/publication-eligibility': { get: expect.any(Object) },
      '/dwellings/{id}': {
        get: expect.any(Object),
        patch: expect.any(Object),
        delete: expect.any(Object),
      },
      '/dwellings/{id}/report': { post: expect.any(Object) },
      '/dwellings/{id}/activate': { patch: expect.any(Object) },
      '/dwellings/{id}/deactivate': { patch: expect.any(Object) },
      '/users/profile': {
        get: expect.any(Object),
        patch: expect.any(Object),
      },
      '/users/subscription': { get: expect.any(Object) },
      '/notifications/deliveries': { get: expect.any(Object) },
      '/notifications/search-preferences': { get: expect.any(Object) },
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

  it('lists every catalog currency sorted by order and code, including disabled currencies', async () => {
    await catalogCurrencyModel.create([
      {
        code: 'USD',
        name: 'Dólar',
        enabled: true,
        order: 2,
        internalNote: 'must not leak',
      },
      {
        code: 'EUR',
        name: 'Euro',
        enabled: false,
        order: 1,
      },
      {
        code: 'CUP',
        name: 'Peso cubano',
        enabled: true,
        order: 1,
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/catalog/currencies')
      .expect(200);

    expect(response.body).toEqual({
      data: [
        { code: 'CUP', name: 'Peso cubano', enabled: true },
        { code: 'EUR', name: 'Euro', enabled: false },
        { code: 'USD', name: 'Dólar', enabled: true },
      ],
    });
  });

  it('lists only visible catalog plans in order and omits plan prices', async () => {
    await catalogPlanModel.create([
      {
        plan: 'PAID',
        description: 'De pago',
        advantages: ['Hasta 4 anuncios'],
        visible: true,
        order: 1,
        price: 20,
        currency: 'USD',
        publicationAllowance: 4,
        capabilities: {
          publications: { included: 4 },
          notificationBlocks: { price: 25, currency: 'CUP' },
        },
      },
      {
        plan: 'FREE',
        description: 'Gratis',
        advantages: ['Publicar 1 anuncio'],
        visible: true,
        order: 1,
        price: 0,
        currency: 'CUP',
        capabilities: { publications: {} },
      },
      {
        plan: 'ADMIN',
        description: 'Oculto',
        visible: false,
        order: 0,
        capabilities: { publications: { included: null } },
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/catalog/plans')
      .expect(200);

    expect(response.body.data).toHaveLength(2);
    expect(response.body.data).toMatchObject([
      {
        plan: 'FREE',
        description: 'Gratis',
        advantages: ['Publicar 1 anuncio'],
        visible: true,
        capabilities: {
          publications: {
            included: 1,
            unlimited: false,
            periodDays: 30,
            visibleWindowDays: 15,
          },
        },
      },
      {
        plan: 'PAID',
        description: 'De pago',
        advantages: ['Hasta 4 anuncios'],
        visible: true,
        publicationAllowance: 4,
        capabilities: {
          publications: { included: 4, unlimited: false },
          notificationBlocks: { price: 25, currency: 'CUP' },
        },
      },
    ]);
    expect(response.body.data[0]).not.toHaveProperty('_id');
    expect(response.body.data[0]).not.toHaveProperty('price');
    expect(response.body.data[0]).not.toHaveProperty('currency');
    expect(response.body.data[1]).not.toHaveProperty('price');
    expect(response.body.data[1]).not.toHaveProperty('currency');
    expect(response.body.data[1]).not.toHaveProperty('order');

    const invalidPlan = await catalogPlanModel.create({
      plan: 'INVALID',
      visible: true,
      order: 0,
      capabilities: { publications: { included: 0 } },
    });
    const invalidAllowance = await request(app.getHttpServer())
      .get('/catalog/plans')
      .expect(422);
    expect(invalidAllowance.body).toMatchObject({
      message: 'Invalid publication allowance for plan INVALID',
      error: 'Unprocessable Entity',
    });
    await catalogPlanModel.deleteOne({ _id: invalidPlan._id });
  });

  it('lists catalog locations with exact province and case-insensitive town filters', async () => {
    await catalogLocationModel.create([
      {
        province: 'La Habana',
        order: 2,
        towns: [
          { name: 'Playa', divisions: ['Miramar', 'Siboney'] },
          { name: 'Centro Habana' },
        ],
      },
      {
        province: 'Matanzas (Norte)',
        order: 1,
        towns: [
          { name: 'Varadero', divisions: ['Centro'] },
          { name: 'Cárdenas', divisions: [] },
        ],
      },
      {
        province: 'Matanzas X Norte',
        order: 1,
        towns: [{ name: 'Varadero', divisions: ['Otra zona'] }],
      },
    ]);

    const allLocations = await request(app.getHttpServer())
      .get('/catalog/locations')
      .expect(200);
    expect(allLocations.body).toEqual({
      data: [
        {
          province: 'Matanzas (Norte)',
          towns: [
            { name: 'Varadero', divisions: ['Centro'] },
            { name: 'Cárdenas', divisions: [] },
          ],
        },
        {
          province: 'Matanzas X Norte',
          towns: [{ name: 'Varadero', divisions: ['Otra zona'] }],
        },
        {
          province: 'La Habana',
          towns: [
            { name: 'Playa', divisions: ['Miramar', 'Siboney'] },
            { name: 'Centro Habana', divisions: [] },
          ],
        },
      ],
    });

    const exactProvince = await request(app.getHttpServer())
      .get('/catalog/locations')
      .query({ province: ' MATANZAS (NORTE) ' })
      .expect(200);
    expect(exactProvince.body.data).toHaveLength(1);
    expect(exactProvince.body.data[0].province).toBe('Matanzas (Norte)');

    const emptyFilters = await request(app.getHttpServer())
      .get('/catalog/locations')
      .query({ province: '', town: '' })
      .expect(200);
    expect(emptyFilters.body.data).toHaveLength(3);

    const matchingTown = await request(app.getHttpServer())
      .get('/catalog/locations')
      .query({ town: '  pLaYa ' })
      .expect(200);
    expect(matchingTown.body).toEqual({
      data: [
        {
          province: 'La Habana',
          towns: [{ name: 'Playa', divisions: ['Miramar', 'Siboney'] }],
        },
      ],
    });

    const missingTown = await request(app.getHttpServer())
      .get('/catalog/locations')
      .query({ town: 'No existe' })
      .expect(200);
    expect(missingTown.body).toEqual({ data: [] });
  });

  it('lists enabled roof options grouped and sorted by category', async () => {
    await catalogRoofOptionModel.create([
      {
        category: 'MATERIAL',
        code: 'TEJA',
        label: 'Teja',
        enabled: true,
        order: 2,
      },
      {
        category: 'MATERIAL',
        code: 'CONCRETO',
        label: 'Concreto',
        enabled: true,
        order: 1,
      },
      {
        category: 'CONDITION',
        code: 'REGULAR',
        label: 'Regular',
        enabled: true,
        order: 2,
      },
      {
        category: 'CONDITION',
        code: 'BUENO',
        label: 'Bueno',
        enabled: true,
        order: 1,
      },
      {
        category: 'MATERIAL',
        code: 'MADERA',
        label: 'Madera deshabilitada',
        enabled: false,
        order: 0,
      },
      {
        category: 'OTHER',
        code: 'OTRO',
        label: 'Categoría no listada',
        enabled: true,
        order: 1,
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/catalog/roof-options')
      .expect(200);

    expect(response.body).toEqual({
      data: {
        materials: [
          {
            category: 'MATERIAL',
            code: 'CONCRETO',
            label: 'Concreto',
            enabled: true,
          },
          {
            category: 'MATERIAL',
            code: 'TEJA',
            label: 'Teja',
            enabled: true,
          },
        ],
        conditions: [
          {
            category: 'CONDITION',
            code: 'BUENO',
            label: 'Bueno',
            enabled: true,
          },
          {
            category: 'CONDITION',
            code: 'REGULAR',
            label: 'Regular',
            enabled: true,
          },
        ],
      },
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

  it('lists all authenticated owner dwellings with pagination, including inactive and expired', async () => {
    const ownerEmail = 'my-dwellings-owner@example.com';
    const otherEmail = 'another-dwellings-owner@example.com';
    const now = new Date();
    const expiredAt = new Date(now.getTime() - 86_400_000);
    const ownerRows = await dwellingModel.create([
      dwellingFixture({
        user: { id: 'owner-id', name: 'Owner', email: ownerEmail },
        publicationStatus: 'ACTIVE',
        activeUntil: new Date(now.getTime() + 86_400_000),
        popular: true,
      }),
      dwellingFixture({
        user: { id: 'owner-id', name: 'Owner', email: ownerEmail },
        publicationStatus: 'INACTIVE',
        activeUntil: null,
      }),
      dwellingFixture({
        user: { id: 'owner-id', name: 'Owner', email: ownerEmail },
        publicationStatus: 'ACTIVE',
        activeUntil: expiredAt,
      }),
      dwellingFixture({
        user: { id: 'owner-id', name: 'Owner', email: ownerEmail },
        source: 'facebook_marketplace',
        activeUntil: null,
      }),
      dwellingFixture({
        user: { id: 'other-id', name: 'Other', email: otherEmail },
        publicationStatus: 'INACTIVE',
      }),
    ]);

    const ownerToken = await new SignJWT({
      email: ownerEmail,
      username: 'Owner',
      verified: true,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('66f000000000000000000088')
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));
    const unverifiedToken = await new SignJWT({
      email: ownerEmail,
      username: 'Owner',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('66f000000000000000000088')
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));

    await request(app.getHttpServer())
      .get('/dwellings/my-dwellings')
      .expect(401);
    await request(app.getHttpServer())
      .get('/dwellings/my-dwellings')
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .expect(403)
      .expect(({ body }) =>
        expect(body).toMatchObject({ error: 'EmailNotVerified' }),
      );

    const pageOne = await request(app.getHttpServer())
      .get('/dwellings/my-dwellings?page=1&limit=2')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    const pageTwo = await request(app.getHttpServer())
      .get('/dwellings/my-dwellings?page=2&limit=2')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(pageOne.body).toMatchObject({
      total: 4,
      totalPages: 2,
      currentPage: 1,
    });
    expect(pageOne.body.data).toHaveLength(2);
    expect(pageTwo.body).toMatchObject({
      total: 4,
      totalPages: 2,
      currentPage: 2,
    });
    expect(pageTwo.body.data).toHaveLength(2);

    const items = [...pageOne.body.data, ...pageTwo.body.data] as Array<
      Record<string, unknown>
    >;
    const dwellingIds = items.map((item) => item.id);
    expect(dwellingIds).toEqual(
      expect.arrayContaining(ownerRows.slice(0, 4).map((row) => String(row._id))),
    );
    expect(dwellingIds).not.toContain(String(ownerRows[4]?._id));
    expect(items.map((item) => item.publicationStatus)).toContain('INACTIVE');
    expect(items.map((item) => item.source)).toContain('facebook_marketplace');
    expect(
      items.some(
        (item) =>
          typeof item.activeUntil === 'string' &&
          new Date(item.activeUntil).getTime() < now.getTime(),
      ),
    ).toBe(true);

    const popularOnly = await request(app.getHttpServer())
      .get('/dwellings/my-dwellings?limit=10&popular=true')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(popularOnly.body.total).toBe(1);
    expect(popularOnly.body.data[0].id).toBe(String(ownerRows[0]?._id));

    await request(app.getHttpServer())
      .get('/dwellings/my-dwellings?page=0')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(400);
  });

  it('serves dwelling detail with optional auth, unique views and owner visibility', async () => {
    const ownerId = new Types.ObjectId().toString();
    const visitorId = new Types.ObjectId().toString();
    const ownerEmail = 'dwelling-detail-owner@example.com';
    const ownerToken = await createVerifiedToken(ownerId, ownerEmail, jwtSecret);
    const visitorToken = await createVerifiedToken(
      visitorId,
      'dwelling-detail-visitor@example.com',
      jwtSecret,
    );
    const active = await dwellingModel.create(
      dwellingFixture({
        user: { id: ownerId, name: 'Owner', email: ownerEmail },
        publicationStatus: 'ACTIVE',
        activeUntil: new Date(Date.now() + 86_400_000),
      }),
    );
    const inactive = await dwellingModel.create(
      dwellingFixture({
        user: { id: ownerId, name: 'Owner', email: ownerEmail },
        publicationStatus: 'INACTIVE',
      }),
    );
    const activeId = String(active._id);
    const inactiveId = String(inactive._id);

    const anonymous = await request(app.getHttpServer())
      .get(`/dwellings/${activeId}`)
      .expect(200);
    expect(anonymous.body).toMatchObject({
      id: String(active._id),
      location: { province: 'La Habana' },
      details: [],
      viewsCount: 0,
    });

    const firstView = await request(app.getHttpServer())
      .get(`/dwellings/${activeId}`)
      .set('Authorization', `Bearer ${visitorToken}`)
      .expect(200);
    const repeatView = await request(app.getHttpServer())
      .get(`/dwellings/${activeId}`)
      .set('Authorization', `Bearer ${visitorToken}`)
      .expect(200);
    expect(firstView.body.viewsCount).toBe(1);
    expect(repeatView.body.viewsCount).toBe(1);
    expect(
      await dwellingViewModel.countDocuments({
        dwellingId: active._id,
        userId: visitorId,
      }),
    ).toBe(1);

    await request(app.getHttpServer())
      .get(`/dwellings/${inactiveId}`)
      .expect(404);
    await request(app.getHttpServer())
      .get(`/dwellings/${inactiveId}`)
      .set('Authorization', `Bearer ${visitorToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/dwellings/${inactiveId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/dwellings/not-an-object-id')
      .expect(400);
  });

  it('requires verified auth for likes and preserves the 201 toggle contract', async () => {
    const ownerId = new Types.ObjectId().toString();
    const likerId = new Types.ObjectId().toString();
    const dwelling = await dwellingModel.create(
      dwellingFixture({
        user: {
          id: ownerId,
          name: 'Like owner',
          email: 'dwelling-like-owner@example.com',
        },
      }),
    );
    const dwellingId = String(dwelling._id);
    const token = await createVerifiedToken(
      likerId,
      'dwelling-liker@example.com',
      jwtSecret,
    );
    const unverifiedToken = await new SignJWT({
      email: 'dwelling-liker@example.com',
      username: '',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(likerId)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));

    await request(app.getHttpServer())
      .get(`/dwellings/${dwellingId}/like`)
      .expect(401);
    await request(app.getHttpServer())
      .post(`/dwellings/${dwellingId}/like`)
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .expect(403);

    const initial = await request(app.getHttpServer())
      .get(`/dwellings/${dwellingId}/like`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(initial.body).toEqual({ liked: false, likesCount: 0 });

    const liked = await request(app.getHttpServer())
      .post(`/dwellings/${dwellingId}/like`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);
    expect(liked.body).toEqual({ liked: true, likesCount: 1 });
    const unliked = await request(app.getHttpServer())
      .post(`/dwellings/${dwellingId}/like`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);
    expect(unliked.body).toEqual({ liked: false, likesCount: 0 });
    expect(
      await dwellingLikeModel.countDocuments({
        dwellingId: dwelling._id,
        userId: likerId,
      }),
    ).toBe(0);

    const concurrent = await Promise.all([
      request(app.getHttpServer())
        .post(`/dwellings/${dwellingId}/like`)
        .set('Authorization', `Bearer ${token}`),
      request(app.getHttpServer())
        .post(`/dwellings/${dwellingId}/like`)
        .set('Authorization', `Bearer ${token}`),
    ]);
    expect(concurrent.map((response) => response.status)).toEqual([201, 201]);
    const finalState = await request(app.getHttpServer())
      .get(`/dwellings/${dwellingId}/like`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(finalState.body.liked).toBe(
      (await dwellingLikeModel.countDocuments({
        dwellingId: dwelling._id,
        userId: likerId,
      })) === 1,
    );
    expect(finalState.body.likesCount).toBe(
      await dwellingLikeModel.countDocuments({ dwellingId: dwelling._id }),
    );
  });

  it('creates dwelling reports with verified auth and the mobile response contract', async () => {
    const ownerId = new Types.ObjectId().toString();
    const reporterId = new Types.ObjectId().toString();
    const dwelling = await dwellingModel.create(
      dwellingFixture({
        user: {
          id: ownerId,
          name: 'Report owner',
          email: 'report-owner@example.com',
        },
      }),
    );
    const dwellingId = String(dwelling._id);
    const token = await createVerifiedToken(
      reporterId,
      'reporter@example.com',
      jwtSecret,
    );
    const unverifiedToken = await new SignJWT({
      email: 'reporter@example.com',
      username: '',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(reporterId)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));

    await request(app.getHttpServer())
      .post(`/dwellings/${dwellingId}/report`)
      .send({ reason: 'NO DISPONIBLE' })
      .expect(401);
    await request(app.getHttpServer())
      .post(`/dwellings/${dwellingId}/report`)
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .send({ reason: 'NO DISPONIBLE' })
      .expect(403);
    await request(app.getHttpServer())
      .post(`/dwellings/${dwellingId}/report`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'INVALID' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/dwellings/not-an-object-id/report')
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'OTROS' })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/dwellings/${new Types.ObjectId().toString()}/report`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'OTROS' })
      .expect(404);

    const response = await request(app.getHttpServer())
      .post(`/dwellings/${dwellingId}/report`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        reason: 'NO DISPONIBLE',
        description: '  Ya fue vendida  ',
      })
      .expect(201);
    expect(response.body).toMatchObject({
      id: expect.any(String),
      dwellingId,
      dwellingOwner: {
        id: ownerId,
        name: 'Report owner',
        email: 'report-owner@example.com',
      },
      reporter: {
        id: reporterId,
        email: 'reporter@example.com',
      },
      reason: 'NO DISPONIBLE',
      description: 'Ya fue vendida',
      createdAt: expect.any(String),
    });
    expect(
      await dwellingReportModel.countDocuments({ dwellingId }),
    ).toBe(1);
  });

  it('patches owned dwellings partially, supports multipart image replacement, and removes only replaced files', async () => {
    const ownerId = new Types.ObjectId().toString();
    const otherId = new Types.ObjectId().toString();
    const email = 'dwelling-update-owner@example.com';
    const dwelling = await dwellingModel.create(
      dwellingFixture({
        user: { id: ownerId, name: 'Update owner', email },
        details: [{
          place: 'Sala',
          amount: 1,
          url: 'https://images.example/old.jpg',
          external_id: 'vivienda360/old',
        }],
      }),
    );
    const dwellingId = String(dwelling._id);
    const token = await createVerifiedToken(ownerId, email, jwtSecret);
    const otherToken = await createVerifiedToken(
      otherId,
      'different-owner@example.com',
      jwtSecret,
    );

    await request(app.getHttpServer())
      .patch(`/dwellings/${dwellingId}`)
      .send({ remark: 'Updated by owner' })
      .expect(401);
    await request(app.getHttpServer())
      .patch(`/dwellings/${dwellingId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ remark: 'Must not update' })
      .expect(403);
    await request(app.getHttpServer())
      .patch('/dwellings/not-an-object-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ remark: 'Invalid id' })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/dwellings/${new Types.ObjectId().toString()}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ remark: 'Missing dwelling' })
      .expect(404);

    const partial = await request(app.getHttpServer())
      .patch(`/dwellings/${dwellingId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ remark: 'Updated by owner', price: null, currency: null })
      .expect(200);
    expect(partial.body).toMatchObject({
      id: dwellingId,
      remark: 'Updated by owner',
    });
    const storedPartial = await dwellingModel.findById(dwelling._id).lean()
      .exec();
    expect(storedPartial?.price).toBeNull();
    expect(storedPartial?.currency).toBeNull();

    imageStorage.deleteImage.mockClear();
    imageUploader.uploadImage.mockClear();
    const multipart = await request(app.getHttpServer())
      .patch(`/dwellings/${dwellingId}`)
      .set('Authorization', `Bearer ${token}`)
      .field('details[0][place]', 'Sala')
      .field('details[0][amount]', '1')
      .attach('files', Buffer.from([0xff, 0xd8, 0xff, 0x00]), {
        filename: 'new-living-room.jpg',
        contentType: 'image/jpeg',
      });
    expect(multipart.status, JSON.stringify(multipart.body)).toBe(200);
    expect(multipart.body.details[0]).toMatchObject({
      url: 'https://images.example/home.jpg',
      public_id: 'vivienda360/test-home',
    });
    expect(imageUploader.uploadImage).toHaveBeenCalledOnce();
    expect(imageStorage.deleteImage).toHaveBeenCalledExactlyOnceWith(
      'vivienda360/old',
    );
  });

  it('activates and deactivates owned dwellings after recalculating coverage', async () => {
    const user = await userModel.create({
      email: 'dwelling-publication-owner@example.com',
      password: 'unused-test-hash',
      name: 'Publication owner',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'FREE',
        status: 'ACTIVE',
        startedAt: new Date(Date.now() - 86_400_000),
        expiresAt: new Date(Date.now() + 29 * 86_400_000),
        ads: [],
      },
    });
    const userId = user._id.toString();
    const token = await createVerifiedToken(
      userId,
      user.email,
      jwtSecret,
    );
    const otherToken = await createVerifiedToken(
      new Types.ObjectId().toString(),
      'other-publication-owner@example.com',
      jwtSecret,
    );
    const first = await dwellingModel.create(
      dwellingFixture({
        user: { id: userId, name: 'Publication owner', email: user.email },
        publicationStatus: 'INACTIVE',
        publicationSource: 'FREE',
      }),
    );
    const firstId = String(first._id);
    await request(app.getHttpServer())
      .patch(`/dwellings/${firstId}/activate`)
      .expect(401);
    await request(app.getHttpServer())
      .patch(`/dwellings/${firstId}/activate`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
    const activated = await request(app.getHttpServer())
      .patch(`/dwellings/${firstId}/activate`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(activated.body).toMatchObject({
      id: String(first._id),
      publicationStatus: 'ACTIVE',
      publicationSource: 'FREE',
    });

    const deactivated = await request(app.getHttpServer())
      .patch(`/dwellings/${firstId}/deactivate`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(deactivated.body.publicationStatus).toBe('INACTIVE');

    const second = await dwellingModel.create(
      dwellingFixture({
        user: { id: userId, name: 'Publication owner', email: user.email },
        publicationStatus: 'INACTIVE',
        publicationSource: 'FREE',
      }),
    );
    const secondId = String(second._id);
    const exhausted = await request(app.getHttpServer())
      .patch(`/dwellings/${secondId}/activate`)
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
    expect(exhausted.body.message).toBe(
      'El plan vigente no permite activar este anuncio',
    );
    expect(
      (await dwellingModel.findById(second._id).lean().exec())
        ?.publicationStatus,
    ).toBe('INACTIVE');
  });

  it('deletes only an owned dwelling, images, likes, and views while retaining reports', async () => {
    const ownerId = new Types.ObjectId().toString();
    const viewerId = new Types.ObjectId();
    const email = 'dwelling-delete-owner@example.com';
    const dwelling = await dwellingModel.create(
      dwellingFixture({
        user: { id: ownerId, name: 'Delete owner', email },
        details: [{
          place: 'Sala',
          amount: 1,
          url: 'https://images.example/to-delete.jpg',
          external_id: 'vivienda360/delete-me',
        }],
        likesCount: 1,
        viewsCount: 1,
      }),
    );
    const dwellingId = String(dwelling._id);
    const token = await createVerifiedToken(ownerId, email, jwtSecret);
    const otherToken = await createVerifiedToken(
      new Types.ObjectId().toString(),
      'other-delete-owner@example.com',
      jwtSecret,
    );
    await connection.collection('dwellinglikes').insertOne({
      dwellingId: dwelling._id,
      userId: viewerId,
    });
    await connection.collection('dwellingviews').insertOne({
      dwellingId: dwelling._id,
      userId: viewerId,
    });
    await dwellingReportModel.create({
      dwellingId,
      dwellingOwner: { id: ownerId, email },
      reporter: { id: viewerId.toString(), email: 'viewer@example.com' },
      reason: 'OTROS',
    });
    imageStorage.deleteImage.mockClear();

    await request(app.getHttpServer())
      .delete(`/dwellings/${dwellingId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/dwellings/${new Types.ObjectId().toString()}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
    const response = await request(app.getHttpServer())
      .delete(`/dwellings/${dwellingId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(response.body).toEqual({
      message: 'Vivienda eliminada correctamente',
    });
    expect(imageStorage.deleteImage).toHaveBeenCalledExactlyOnceWith(
      'vivienda360/delete-me',
    );
    expect(await dwellingModel.exists({ _id: dwelling._id })).toBeNull();
    expect(
      await connection.collection('dwellinglikes').countDocuments({
        dwellingId: dwelling._id,
      }),
    ).toBe(0);
    expect(
      await connection.collection('dwellingviews').countDocuments({
        dwellingId: dwelling._id,
      }),
    ).toBe(0);
    expect(await dwellingReportModel.countDocuments({ dwellingId })).toBe(1);
  });

  it('creates JSON and multipart dwellings, recalculating coverage and assigning uploads in order', async () => {
    const userId = new Types.ObjectId().toString();
    const email = 'dwelling-create-owner@example.com';
    const now = new Date();
    const startedAt = new Date(now.getTime() - 86_400_000);
    const expiresAt = new Date(now.getTime() + 29 * 86_400_000);
    await userModel.create({
      _id: userId,
      email,
      password: 'unused-test-hash',
      name: 'Create Owner',
      phone: '+5350000000',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'FREE',
        status: 'ACTIVE',
        startedAt,
        expiresAt,
        ads: [],
      },
    });
    await catalogCurrencyModel.updateOne(
      { code: 'CUP' },
      { $set: { code: 'CUP', name: 'Peso cubano', enabled: true } },
      { upsert: true },
    );
    await catalogRoofOptionModel.updateOne(
      { category: 'MATERIAL', code: 'TILE' },
      { $set: { category: 'MATERIAL', code: 'TILE', label: 'Teja', enabled: true } },
      { upsert: true },
    );
    await catalogRoofOptionModel.updateOne(
      { category: 'CONDITION', code: 'GOOD' },
      { $set: { category: 'CONDITION', code: 'GOOD', label: 'Bueno', enabled: true } },
      { upsert: true },
    );

    const token = await createVerifiedToken(userId, email, jwtSecret);
    const payload = {
      location: {
        address: 'Calle 5',
        division: 'Centro',
        town: 'Playa',
        province: 'La Habana',
      },
      contact: { name: 'Create Owner', phone: '+5350000000' },
      details: [{ place: 'Fachada', amount: 1 }],
      features: {
        category: 'casa',
        floor: 1,
        cesspool: false,
        meter: '110-220v',
        telephone: false,
        internet: false,
      },
      roof: {
        composition: 'COMPLETE',
        sections: [{ materialCode: 'TILE', conditionCode: 'GOOD', places: [] }],
      },
      listingType: 'venta',
      price: 25000,
      currency: 'CUP',
      source: 'M’Bohio',
    };

    await request(app.getHttpServer())
      .post('/dwellings/create')
      .send(payload)
      .expect(401);
    const unverifiedToken = await new SignJWT({
      email,
      username: 'Create Owner',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));
    await request(app.getHttpServer())
      .post('/dwellings/create')
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .send(payload)
      .expect(403);

    const created = await request(app.getHttpServer())
      .post('/dwellings/create')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);
    expect(created.body).toMatchObject({
      user: {
        id: userId,
        email,
        name: 'Create Owner',
      },
      publicationStatus: 'ACTIVE',
      publicationSource: 'FREE',
      currency: 'CUP',
    });
    expect(created.body.details).toHaveLength(1);

    const multipart = await request(app.getHttpServer())
      .post('/dwellings/create')
      .set('Authorization', `Bearer ${token}`)
      .field('location[address]', 'Calle 6')
      .field('location[division]', 'Centro')
      .field('location[town]', 'Playa')
      .field('location[province]', 'La Habana')
      .field('contact[name]', 'Create Owner')
      .field('contact[phone]', '+5350000000')
      .field('details[0][place]', 'Sala')
      .field('details[0][amount]', '1')
      .field('features[category]', 'casa')
      .field('features[floor]', '1')
      .field('features[cesspool]', 'false')
      .field('features[meter]', '110-220v')
      .field('features[telephone]', 'false')
      .field('features[internet]', 'false')
      .field('roof[composition]', 'COMPLETE')
      .field('roof[sections][0][materialCode]', 'TILE')
      .field('roof[sections][0][conditionCode]', 'GOOD')
      .field('listingType', 'venta')
      .field('price', '25000')
      .field('currency', 'CUP')
      .field('source', 'M’Bohio')
      .attach('files', Buffer.from([0xff, 0xd8, 0xff, 0x00]), {
        filename: 'living-room.jpg',
        contentType: 'image/jpeg',
      });
    expect(multipart.status, JSON.stringify(multipart.body)).toBe(201);
    expect(multipart.body.details[0]).toMatchObject({
      url: 'https://images.example/home.jpg',
      public_id: 'vivienda360/test-home',
    });
    expect(imageUploader.uploadImage).toHaveBeenCalled();
    expect(multipart.body.publicationStatus).toBe('INACTIVE');
  });

  it('requires a valid JWT and a verified email for publication eligibility', async () => {
    const userId = new Types.ObjectId().toString();
    const unverifiedToken = await new SignJWT({
      email: 'unverified-publication@example.com',
      username: 'Unverified',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));

    await request(app.getHttpServer())
      .get('/dwellings/publication-eligibility')
      .expect(401);
    await request(app.getHttpServer())
      .get('/dwellings/publication-eligibility')
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .expect(403)
      .expect(({ body }) =>
        expect(body).toMatchObject({ error: 'EmailNotVerified' }),
      );
  });

  it('returns free and featured publication coverage with legacy reason and add-on fields', async () => {
    const now = new Date();
    const freeUserId = new Types.ObjectId();
    const freeStartedAt = new Date(now.getTime() - 86_400_000);
    const freeExpiresAt = new Date(now.getTime() + 29 * 86_400_000);
    const freeEmail = 'publication-free@example.com';
    await userModel.create({
      _id: freeUserId,
      email: freeEmail,
      password: 'unused-test-hash',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'FREE',
        status: 'ACTIVE',
        startedAt: freeStartedAt,
        expiresAt: freeExpiresAt,
        ads: [],
      },
    });
    const freeToken = await createVerifiedToken(
      freeUserId.toString(),
      freeEmail,
      jwtSecret,
    );

    const initiallyCovered = await request(app.getHttpServer())
      .get('/dwellings/publication-eligibility')
      .set('Authorization', `Bearer ${freeToken}`)
      .expect(200);
    expect(initiallyCovered.body).toEqual({
      covered: true,
      reason: null,
      included: 1,
      unlimited: false,
      addonPrice: null,
      addonCurrency: null,
    });

    await dwellingModel.create(
      dwellingFixture({
        user: {
          id: freeUserId.toString(),
          name: 'Free Owner',
          email: freeEmail,
        },
        createdAt: new Date(now.getTime() - 60_000),
      }),
    );
    const freeLimitReached = await request(app.getHttpServer())
      .get('/dwellings/publication-eligibility')
      .set('Authorization', `Bearer ${freeToken}`)
      .expect(200);
    expect(freeLimitReached.body).toEqual({
      covered: false,
      reason: 'FREE_COVERAGE_UNAVAILABLE',
      included: 1,
      unlimited: false,
      addonPrice: 50,
      addonCurrency: 'CUP',
    });

    await catalogPlanModel.updateOne(
      { plan: 'PAID' },
      {
        $set: {
          plan: 'PAID',
          capabilities: { publications: { included: 1 } },
        },
      },
      { upsert: true },
    ).exec();
    const paidUserId = new Types.ObjectId();
    const paidEmail = 'publication-paid@example.com';
    await userModel.create({
      _id: paidUserId,
      email: paidEmail,
      password: 'unused-test-hash',
      isActive: true,
      fcmTokens: [],
      subscription: {
        plan: 'PAID',
        status: 'ACTIVE',
        startedAt: freeStartedAt,
        expiresAt: freeExpiresAt,
        ads: [],
      },
    });
    await dwellingModel.create(
      dwellingFixture({
        user: {
          id: paidUserId.toString(),
          name: 'Paid Owner',
          email: paidEmail,
        },
        publicationStatus: 'ACTIVE',
        publicationSource: 'FEATURED_PLAN',
        activeUntil: null,
      }),
    );
    const paidToken = await createVerifiedToken(
      paidUserId.toString(),
      paidEmail,
      jwtSecret,
    );

    const paidLimitReached = await request(app.getHttpServer())
      .get('/dwellings/publication-eligibility')
      .set('Authorization', `Bearer ${paidToken}`)
      .expect(200);
    expect(paidLimitReached.body).toEqual({
      covered: false,
      reason: 'PLAN_LIMIT_REACHED',
      included: 1,
      unlimited: false,
      addonPrice: 50,
      addonCurrency: 'CUP',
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

    await request(app.getHttpServer())
      .patch('/users/profile')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .send({ name: 'No permitido todavía' })
      .expect(403)
      .expect(({ body }) =>
        expect(body).toMatchObject({ error: 'EmailNotVerified' }),
      );

    await request(app.getHttpServer())
      .get('/users/subscription')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(403)
      .expect(({ body }) =>
        expect(body).toMatchObject({ error: 'EmailNotVerified' }),
      );
    await request(app.getHttpServer())
      .get('/notifications/deliveries')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(403)
      .expect(({ body }) =>
        expect(body).toMatchObject({ error: 'EmailNotVerified' }),
      );
    await request(app.getHttpServer())
      .get('/notifications/search-preferences')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(403)
      .expect(({ body }) =>
        expect(body).toMatchObject({ error: 'EmailNotVerified' }),
      );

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

    const subscription = await request(app.getHttpServer())
      .get('/users/subscription')
      .set('Authorization', `Bearer ${legacyToken}`)
      .expect(200);
    expect(subscription.body).toEqual(response.body.subscription);
  });

  it('patches only allowed non-empty profile fields and returns the full updated profile', async () => {
    const legacyToken = await createLegacyToken(registeredUserId, jwtSecret);
    await userModel.updateOne(
      { _id: registeredUserId },
      {
        $set: {
          name: 'Nombre anterior',
          surname: 'Apellido anterior',
          phone: '+5350000000',
          address: 'Dirección anterior',
        },
      },
    );

    await request(app.getHttpServer()).patch('/users/profile').expect(401);

    const updated = await request(app.getHttpServer())
      .patch('/users/profile')
      .set('Authorization', `Bearer ${legacyToken}`)
      .send({
        name: 'Nombre actualizado',
        surname: '',
        phone: '',
        address: 'Nueva dirección',
        isActive: true,
        subscription: { plan: 'ADMIN', status: 'ACTIVE' },
      })
      .expect(200);

    expect(updated.body).toMatchObject({
      id: registeredUserId,
      name: 'Nombre actualizado',
      surname: 'Apellido anterior',
      phone: '+5350000000',
      address: 'Nueva dirección',
      isActive: false,
      subscription: { plan: 'FREE' },
    });
    expect(updated.body).not.toHaveProperty('password');
    expect(updated.body.subscription.plan).toBe('FREE');

    const storedUser = await userModel.findById(registeredUserId).lean().exec();
    expect(storedUser).toMatchObject({
      name: 'Nombre actualizado',
      surname: 'Apellido anterior',
      phone: '+5350000000',
      address: 'Nueva dirección',
      isActive: false,
      subscription: { plan: 'FREE' },
    });

    const emptyUpdate = await request(app.getHttpServer())
      .patch('/users/profile')
      .set('Authorization', `Bearer ${legacyToken}`)
      .send({ name: '', surname: '', phone: '', address: '' })
      .expect(200);
    expect(emptyUpdate.body).toMatchObject({
      name: 'Nombre actualizado',
      surname: 'Apellido anterior',
      phone: '+5350000000',
      address: 'Nueva dirección',
    });

    await request(app.getHttpServer())
      .patch('/users/profile')
      .set('Authorization', `Bearer ${legacyToken}`)
      .send({ phone: 123 })
      .expect(400);
  });

  it('lists authenticated notification data with sorted order and read-only compatibility projections', async () => {
    await request(app.getHttpServer())
      .get('/users/subscription')
      .expect(401);
    await request(app.getHttpServer())
      .get('/notifications/deliveries')
      .expect(401);
    await request(app.getHttpServer())
      .get('/notifications/search-preferences')
      .expect(401);

    const legacyToken = await createLegacyToken(registeredUserId, jwtSecret);
    const olderDeliveryDate = new Date('2026-12-01T10:00:00.000Z');
    const newerDeliveryDate = new Date('2026-12-02T10:00:00.000Z');
    const olderDelivery = newNotificationId();
    const newerDelivery = newNotificationId();

    await notificationDeliveryModel.create([
      {
        _id: olderDelivery,
        userId: registeredUserId,
        createdAt: olderDeliveryDate,
        status: 'SENT',
        readAt: null,
        failureReason: null,
        dwellings: [{ dwellingId: 'dwelling-1', title: null }],
      },
      {
        _id: newerDelivery,
        userId: registeredUserId,
        createdAt: newerDeliveryDate,
        status: 'SENT',
      },
      {
        userId: '66f000000000000000000099',
        createdAt: newerDeliveryDate,
        status: 'OTHER_USER',
      },
    ]);

    const deliveries = await request(app.getHttpServer())
      .get('/notifications/deliveries')
      .set('Authorization', `Bearer ${legacyToken}`)
      .expect(200);
    expect(deliveries.body.data).toHaveLength(2);
    expect(deliveries.body.data[0]).toMatchObject({
      id: newerDelivery.toString(),
      userId: registeredUserId,
      status: 'SENT',
    });
    expect(deliveries.body.data[1]).toMatchObject({
      id: olderDelivery.toString(),
      dwellings: [{ dwellingId: 'dwelling-1' }],
    });
    expect(deliveries.body.data[1]).not.toHaveProperty('_id');
    expect(deliveries.body.data[1]).not.toHaveProperty('readAt');
    expect(deliveries.body.data[1]).not.toHaveProperty('failureReason');
    expect(deliveries.body.data[1].dwellings[0]).not.toHaveProperty('title');

    const olderPreferenceDate = new Date('2026-12-01T10:00:00.000Z');
    const expiredPreferenceId = newNotificationId();
    const futurePreferenceId = newNotificationId();
    await searchPreferenceModel.create([
      {
        _id: expiredPreferenceId,
        userId: registeredUserId,
        createdAt: olderPreferenceDate,
        status: 'ACTIVE',
        paidExpiresAt: new Date('2026-12-02T00:00:00.000Z'),
        notificationWindows: [],
        provinces: null,
        towns: null,
        categories: null,
        maxPrice: null,
      },
      {
        _id: futurePreferenceId,
        userId: registeredUserId,
        createdAt: new Date('2026-12-03T10:00:00.000Z'),
        status: 'PAUSED',
        paidExpiresAt: new Date('2026-12-04T00:00:00.000Z'),
        notificationWindows: 'invalid',
      },
      {
        userId: '66f000000000000000000099',
        createdAt: olderPreferenceDate,
        status: 'OTHER_USER',
      },
    ]);

    const preferences = await request(app.getHttpServer())
      .get('/notifications/search-preferences')
      .set('Authorization', `Bearer ${legacyToken}`)
      .expect(200);
    expect(preferences.body.data).toHaveLength(2);
    expect(preferences.body.data[0]).toMatchObject({
      id: expiredPreferenceId.toString(),
      status: 'EXPIRED',
      provinces: [],
      towns: [],
      categories: [],
      notificationWindows: [
        { period: 'MORNING', startTime: '01:00', endTime: '11:59' },
      ],
    });
    expect(preferences.body.data[0]).not.toHaveProperty('maxPrice');
    expect(preferences.body.data[0]).not.toHaveProperty('_id');
    expect(preferences.body.data[1]).toMatchObject({
      id: futurePreferenceId.toString(),
      status: 'PAUSED',
      notificationWindows: [
        { period: 'MORNING', startTime: '01:00', endTime: '11:59' },
      ],
    });
    const storedExpiredPreference = await searchPreferenceModel
      .findById(expiredPreferenceId)
      .lean()
      .exec();
    expect(storedExpiredPreference?.status).toBe('ACTIVE');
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

  it('resets and changes passwords through both recovery and authenticated flows', async () => {
    const resetResponse = await request(app.getHttpServer())
      .post('/users/reset-password')
      .send({ email: 'TEST.USER@example.com' })
      .expect(200);
    expect(resetResponse.body).toEqual({
      message: 'Correo de recuperación enviado',
    });
    expect(sentPasswordResetEmails).toHaveLength(1);
    expect(sentPasswordResetEmails[0]).toMatchObject({
      userId: registeredUserId,
      email: 'test.user@example.com',
      token: expect.stringMatching(/^[a-f\d]{64}$/i),
    });
    const firstResetToken = sentPasswordResetEmails[0]?.token;

    await request(app.getHttpServer())
      .post('/users/reset-password')
      .send({ email: 'test.user@example.com' })
      .expect(200);
    expect(sentPasswordResetEmails).toHaveLength(2);
    expect(sentPasswordResetEmails[1]?.token).not.toBe(firstResetToken);

    const resetToken = await passwordResetTokenModel
      .findOne({ userId: registeredUserId })
      .lean()
      .exec();
    expect(resetToken?.token).toBe(sentPasswordResetEmails[1]?.token);
    expect(
      await passwordResetTokenModel.countDocuments({ userId: registeredUserId }),
    ).toBe(1);
    expect(resetToken?.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(resetToken?.expiresAt.getTime()).toBeLessThanOrEqual(
      Date.now() + 60 * 60_000,
    );

    await request(app.getHttpServer())
      .post('/users/change-password')
      .send({
        userId: registeredUserId,
        token: sentPasswordResetEmails[1]?.token,
        newPassword: 'recovery-password',
      })
      .expect(200)
      .expect(({ body }) =>
        expect(body).toEqual({
          message: 'Contraseña actualizada exitosamente',
        }),
      );
    expect(
      await passwordResetTokenModel.countDocuments({ userId: registeredUserId }),
    ).toBe(0);

    await request(app.getHttpServer())
      .post('/users/change-password')
      .send({
        userId: registeredUserId,
        token: sentPasswordResetEmails[1]?.token,
        newPassword: 'another-password',
      })
      .expect(404);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'test.user@example.com',
        password: 'recovery-password',
      })
      .expect(200);
    await request(app.getHttpServer())
      .post('/users/change-password')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .send({ newPassword: 'authenticated-password' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/users/change-password')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .send({
        currentPassword: 'incorrect-password',
        newPassword: 'authenticated-password',
      })
      .expect(401);
    await request(app.getHttpServer())
      .post('/users/change-password')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .send({
        currentPassword: 'recovery-password',
        newPassword: 'authenticated-password',
      })
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'test.user@example.com',
        password: 'authenticated-password',
      })
      .expect(200);
  });

  it('resends an OTP and verifies the account with one-time token semantics', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'test.user@example.com',
        password: 'authenticated-password',
      })
      .expect(200);
    expect(login.body.verified).toBe(false);

    const resend = await request(app.getHttpServer())
      .post('/auth/verification-otp')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(201);
    expect(resend.body).toMatchObject({
      message: 'Código de verificación reenviado',
      expiresAt: expect.any(String),
    });
    expect(sentVerificationEmails).toHaveLength(2);
    expect(sentVerificationEmails[1]).toMatchObject({
      userId: registeredUserId,
      email: 'test.user@example.com',
      otp: expect.stringMatching(/^\d{6}$/),
    });

    let otpDocument = await verificationTokenModel
      .findOne({ userId: registeredUserId })
      .lean()
      .exec();
    expect(otpDocument?.token).toBe(sentVerificationEmails[1]?.otp);
    expect(otpDocument?.expiresAt.toISOString()).toBe(resend.body.expiresAt);

    await verificationTokenModel.updateOne(
      { userId: registeredUserId },
      { $set: { expiresAt: new Date(Date.now() - 1_000) } },
    ).exec();
    await request(app.getHttpServer())
      .post('/users/validate-otp')
      .send({
        userId: registeredUserId,
        otp: sentVerificationEmails[1]?.otp,
      })
      .expect(400)
      .expect(({ body }) =>
        expect(body.message).toBe('El código de verificación ha expirado'),
      );
    expect(
      await verificationTokenModel.countDocuments({ userId: registeredUserId }),
    ).toBe(0);

    await request(app.getHttpServer())
      .post('/auth/verification-otp')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(201);
    expect(sentVerificationEmails).toHaveLength(3);
    const freshOtp = sentVerificationEmails[2]!.otp;
    const wrongOtp = `${freshOtp[0] === '0' ? '1' : '0'}${freshOtp.slice(1)}`;

    await request(app.getHttpServer())
      .post('/users/validate-otp')
      .send({ userId: registeredUserId, otp: wrongOtp })
      .expect(400)
      .expect(({ body }) =>
        expect(body.message).toBe('El código de verificación es incorrecto'),
      );
    expect(
      await verificationTokenModel.countDocuments({ userId: registeredUserId }),
    ).toBe(1);

    const verified = await request(app.getHttpServer())
      .post('/users/validate-otp')
      .send({ userId: registeredUserId, otp: freshOtp })
      .expect(200);
    expect(verified.body).toMatchObject({
      message: 'Cuenta verificada exitosamente',
      id: registeredUserId,
      access_token: expect.any(String),
      verified: true,
    });
    expect(
      await verificationTokenModel.countDocuments({ userId: registeredUserId }),
    ).toBe(0);
    expect((await userModel.findById(registeredUserId).lean().exec())?.isActive)
      .toBe(true);

    await request(app.getHttpServer())
      .get('/users/profile')
      .set('Authorization', `Bearer ${verified.body.access_token as string}`)
      .expect(200);
  });

  it('serves public app deep-link redirect pages with encoded values', async () => {
    const verify = await request(app.getHttpServer())
      .get('/users/verify-redirect')
      .query({ userId: 'user/id', otp: '12/34' })
      .expect(200)
      .expect('Content-Type', /text\/html/);

    expect(verify.text).toContain(
      '<a href="org.mibohio.app://verify/user%2Fid/code/12%2F34">',
    );
    expect(verify.text).toContain(
      'window.location.href="org.mibohio.app://verify/user%2Fid/code/12%2F34"',
    );
    expect(verify.text).toContain('},1500)');

    const changePassword = await request(app.getHttpServer())
      .get('/users/change-password-redirect')
      .query({ userId: 'user/id', token: 'reset token' })
      .expect(200)
      .expect('Content-Type', /text\/html/);

    expect(changePassword.text).toContain(
      '<a href="org.mibohio.app://change_password?userId=user%2Fid&amp;token=reset%20token">',
    );
    expect(changePassword.text).toContain(
      'window.location.href="org.mibohio.app://change_password?userId=user%2Fid&token=reset%20token"',
    );

    const missingValues = await request(app.getHttpServer())
      .get('/users/verify-redirect')
      .expect(200);
    expect(missingValues.text).toContain(
      'org.mibohio.app://verify/undefined/code/undefined',
    );
  });

  it('requires a verified session and records FCM tokens idempotently', async () => {
    const verifiedToken = await createVerifiedToken(
      registeredUserId,
      'test.user@example.com',
      jwtSecret,
    );
    const unverifiedToken = await new SignJWT({
      email: 'test.user@example.com',
      username: '',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(registeredUserId)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));

    await request(app.getHttpServer())
      .post('/users/fcm-token')
      .send({ token: 'device-token' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/users/fcm-token')
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .send({ token: 'device-token' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/users/fcm-token')
      .set('Authorization', `Bearer ${verifiedToken}`)
      .send({ token: '' })
      .expect(400)
      .expect(({ body }) =>
        expect(body.message).toContain(
          'El token de notificaciones es obligatorio',
        ),
      );

    const registered = await request(app.getHttpServer())
      .post('/users/fcm-token')
      .set('Authorization', `Bearer ${verifiedToken}`)
      .send({ token: 'device-token' })
      .expect(200);
    expect(registered.body).toEqual({
      message: 'FCM token registrado exitosamente',
    });

    await request(app.getHttpServer())
      .post('/users/fcm-token')
      .set('Authorization', `Bearer ${verifiedToken}`)
      .send({ token: 'device-token' })
      .expect(200);

    const storedUser = await userModel.findById(registeredUserId).lean().exec();
    expect(storedUser?.fcmTokens).toEqual(['device-token']);
  });

  it('requires a verified session and removes FCM tokens idempotently', async () => {
    const verifiedToken = await createVerifiedToken(
      registeredUserId,
      'test.user@example.com',
      jwtSecret,
    );
    const unverifiedToken = await new SignJWT({
      email: 'test.user@example.com',
      username: '',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(registeredUserId)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));

    await request(app.getHttpServer())
      .delete('/users/fcm-token')
      .send({ token: 'device-token' })
      .expect(401);

    await request(app.getHttpServer())
      .delete('/users/fcm-token')
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .send({ token: 'device-token' })
      .expect(403);

    await request(app.getHttpServer())
      .delete('/users/fcm-token')
      .set('Authorization', `Bearer ${verifiedToken}`)
      .send({ token: '' })
      .expect(400)
      .expect(({ body }) =>
        expect(body.message).toContain(
          'El token de notificaciones es obligatorio',
        ),
      );

    const removed = await request(app.getHttpServer())
      .delete('/users/fcm-token')
      .set('Authorization', `Bearer ${verifiedToken}`)
      .send({ token: 'device-token' })
      .expect(200);
    expect(removed.body).toEqual({
      message: 'FCM token removido exitosamente',
    });

    await request(app.getHttpServer())
      .delete('/users/fcm-token')
      .set('Authorization', `Bearer ${verifiedToken}`)
      .send({ token: 'device-token' })
      .expect(200);

    const storedUser = await userModel.findById(registeredUserId).lean().exec();
    expect(storedUser?.fcmTokens).toEqual([]);
  });

  it('blocks account deletion while Mi Bohío credits remain', async () => {
    await request(app.getHttpServer())
      .delete('/users/account')
      .expect(401);

    const unknownUserToken = await createVerifiedToken(
      new Types.ObjectId().toString(),
      'missing-user@example.com',
      jwtSecret,
    );
    await request(app.getHttpServer())
      .delete('/users/account')
      .set('Authorization', `Bearer ${unknownUserToken}`)
      .expect(404);

    const user = await userModel.create({
      email: `credit-blocked-${new Types.ObjectId().toString()}@example.com`,
      password: 'hash',
      isActive: true,
      fcmTokens: [],
    });
    const userId = user._id.toString();
    const dwelling = await dwellingModel.create(
      dwellingFixture({
        user: { id: userId, name: 'Account owner', email: user.email },
        details: [{ external_id: 'account-images/keep-me' }],
      }),
    );
    await creditAccountModel.create({ userId, balanceCredits: 1 });
    imageStorage.deleteImage.mockClear();

    const token = await createVerifiedToken(userId, user.email, jwtSecret);
    const response = await request(app.getHttpServer())
      .delete('/users/account')
      .set('Authorization', `Bearer ${token}`)
      .expect(409);

    expect(response.body).toMatchObject({
      statusCode: 409,
      message: 'Usa tus créditos Mi Bohío antes de eliminar la cuenta',
    });
    expect(await userModel.exists({ _id: user._id })).not.toBeNull();
    expect(await dwellingModel.exists({ _id: dwelling._id })).not.toBeNull();
    expect(imageStorage.deleteImage).not.toHaveBeenCalled();
  });

  it('returns the authenticated user credit balance, defaulting to zero', async () => {
    await request(app.getHttpServer())
      .get('/me/credit-account')
      .expect(401);

    const userId = new Types.ObjectId().toString();
    const unverifiedToken = await new SignJWT({
      email: 'credit-balance@example.com',
      username: '',
      verified: false,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(jwtSecret));
    await request(app.getHttpServer())
      .get('/me/credit-account')
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .expect(403);

    const noAccountToken = await createVerifiedToken(
      userId,
      'credit-balance@example.com',
      jwtSecret,
    );
    const noAccount = await request(app.getHttpServer())
      .get('/me/credit-account')
      .set('Authorization', `Bearer ${noAccountToken}`)
      .expect(200);
    expect(noAccount.body).toEqual({ balanceCredits: 0 });

    const fundedUserId = new Types.ObjectId().toString();
    await creditAccountModel.create({
      userId: fundedUserId,
      balanceCredits: 17,
    });
    const fundedToken = await createVerifiedToken(
      fundedUserId,
      'funded-credit-user@example.com',
      jwtSecret,
    );
    const funded = await request(app.getHttpServer())
      .get('/me/credit-account')
      .set('Authorization', `Bearer ${fundedToken}`)
      .expect(200);
    expect(funded.body).toEqual({ balanceCredits: 17 });
  });

  it('deletes the user and cascades associated account data', async () => {
    const user = await userModel.create({
      email: `account-delete-${new Types.ObjectId().toString()}@example.com`,
      password: 'hash',
      isActive: true,
      fcmTokens: ['device-token'],
    });
    const userId = user._id.toString();
    const userObjectId = user._id;
    const otherUserId = new Types.ObjectId();
    const ownedDwelling = await dwellingModel.create(
      dwellingFixture({
        user: { id: userId, name: 'Account owner', email: user.email },
        details: [
          { external_id: 'account-images/first' },
          { external_id: 'account-images/first' },
          { external_id: 'account-images/second' },
        ],
      }),
    );
    const otherDwelling = await dwellingModel.create(
      dwellingFixture({
        user: {
          id: otherUserId.toString(),
          name: 'Other owner',
          email: 'other-owner@example.com',
        },
        likesCount: 2,
      }),
    );
    await creditAccountModel.create({ userId, balanceCredits: 0 });

    await connection.collection('dwellinglikes').insertMany([
      { userId: userObjectId, dwellingId: ownedDwelling._id },
      { userId: userObjectId, dwellingId: otherDwelling._id },
      { userId: otherUserId, dwellingId: ownedDwelling._id },
      { userId: otherUserId, dwellingId: otherDwelling._id },
    ]);
    await connection.collection('dwellingviews').insertMany([
      { userId: userObjectId, dwellingId: ownedDwelling._id },
      { userId: userObjectId, dwellingId: otherDwelling._id },
      { userId: otherUserId, dwellingId: ownedDwelling._id },
    ]);
    await searchPreferenceModel.create({ userId, query: 'owned preference' });
    await notificationDeliveryModel.create({ userId, kind: 'test' });
    await verificationTokenModel.create({
      userId: userObjectId,
      token: 'verification-token',
      expiresAt: new Date(Date.now() + 60_000),
    });
    await passwordResetTokenModel.create({
      userId: userObjectId,
      token: 'password-reset-token',
      expiresAt: new Date(Date.now() + 60_000),
    });
    await connection.collection('contactmessages').insertMany([
      { user: { id: userId }, message: 'owned contact' },
      { user: { id: otherUserId.toString() }, message: 'other contact' },
    ]);
    imageStorage.deleteImage.mockClear();

    const token = await createVerifiedToken(userId, user.email, jwtSecret);
    const response = await request(app.getHttpServer())
      .delete('/users/account')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body).toEqual({
      message: 'Cuenta eliminada exitosamente',
    });
    expect(imageStorage.deleteImage.mock.calls.map(([id]) => id)).toEqual([
      'account-images/first',
      'account-images/second',
    ]);
    expect(await userModel.exists({ _id: userObjectId })).toBeNull();
    expect(await creditAccountModel.countDocuments({ userId })).toBe(0);
    expect(await dwellingModel.exists({ _id: ownedDwelling._id })).toBeNull();
    expect(
      (await dwellingModel.findById(otherDwelling._id).lean().exec())
        ?.likesCount,
    ).toBe(1);
    expect(
      await connection
        .collection('dwellinglikes')
        .countDocuments({ userId: userObjectId }),
    ).toBe(0);
    expect(
      await connection
        .collection('dwellinglikes')
        .countDocuments({ dwellingId: ownedDwelling._id }),
    ).toBe(0);
    expect(
      await connection
        .collection('dwellingviews')
        .countDocuments({ userId: userObjectId }),
    ).toBe(0);
    expect(
      await connection
        .collection('dwellingviews')
        .countDocuments({ dwellingId: ownedDwelling._id }),
    ).toBe(0);
    expect(await searchPreferenceModel.countDocuments({ userId })).toBe(0);
    expect(await notificationDeliveryModel.countDocuments({ userId })).toBe(0);
    expect(
      await verificationTokenModel.countDocuments({ userId: userObjectId }),
    ).toBe(0);
    expect(
      await passwordResetTokenModel.countDocuments({ userId: userObjectId }),
    ).toBe(0);
    expect(
      await connection
        .collection('contactmessages')
        .countDocuments({ 'user.id': userId }),
    ).toBe(0);
    expect(
      await connection.collection('contactmessages').countDocuments(),
    ).toBe(1);
    expect(
      await connection
        .collection('dwellinglikes')
        .countDocuments({ userId: otherUserId }),
    ).toBe(1);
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

function newNotificationId(): import('mongoose').Types.ObjectId {
  return new Types.ObjectId();
}

async function createLegacyToken(
  userId: string,
  jwtSecret: string,
): Promise<string> {
  return new SignJWT({
    email: 'test.user@example.com',
    username: '',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('1d')
    .sign(new TextEncoder().encode(jwtSecret));
}

async function createVerifiedToken(
  userId: string,
  email: string,
  jwtSecret: string,
): Promise<string> {
  return new SignJWT({ email, username: '', verified: true })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(jwtSecret));
}
