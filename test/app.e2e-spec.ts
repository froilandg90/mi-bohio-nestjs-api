import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/shared/infrastructure/http/configure-app.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('serves an OpenAPI document for the web client', async () => {
    const response = await request(app.getHttpServer())
      .get('/openapi.json')
      .set('Origin', 'https://app.mibohio.org')
      .expect(200)
      .expect('Access-Control-Allow-Origin', 'https://app.mibohio.org');

    expect(response.body).toMatchObject({
      openapi: expect.stringMatching(/^3\./),
      info: {
        title: 'Mi Bohío API',
        version: '1.0.0',
      },
      paths: {
        '/': {
          get: {
            summary: 'Comprobar que la API responde',
          },
        },
        '/openapi.json': {
          get: {
            summary: 'Documento OpenAPI',
          },
        },
      },
    });
  });

  it('serves the Swagger UI', () => {
    return request(app.getHttpServer())
      .get('/docs')
      .expect(200)
      .expect('Content-Type', /text\/html/);
  });

  afterEach(async () => {
    await app.close();
  });
});
