import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const API_ORIGINS = new Set([
  'https://app.mibohio.org',
  'https://admin.mibohio.org',
  'https://mibohio.org',
  'https://www.mibohio.org',
]);

function getConfiguredOrigins(): Set<string> {
  const configuredOrigins = process.env.CORS_ORIGINS ?? '';

  return new Set(
    configuredOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0)
      .flatMap((origin) => {
        try {
          const parsedOrigin = new URL(origin);
          if (!['http:', 'https:'].includes(parsedOrigin.protocol)) {
            return [];
          }

          return [parsedOrigin.origin];
        } catch {
          return [];
        }
      }),
  );
}

function isAllowedOrigin(
  origin: string | undefined,
  configuredOrigins: Set<string>,
): boolean {
  if (!origin) {
    return true;
  }

  if (API_ORIGINS.has(origin) || configuredOrigins.has(origin)) {
    return true;
  }

  try {
    const parsedOrigin = new URL(origin);
    const isLocalhost =
      ['http:', 'https:'].includes(parsedOrigin.protocol) &&
      ['localhost', '127.0.0.1', '[::1]'].includes(parsedOrigin.hostname);
    const isFirefoxExtension =
      parsedOrigin.protocol === 'moz-extension:' &&
      /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(
        parsedOrigin.hostname,
      );

    return isLocalhost || isFirefoxExtension;
  } catch {
    return false;
  }
}

export function configureApp(app: INestApplication): void {
  const configuredOrigins = getConfiguredOrigins();
  const corsOrigin = (
    origin: string | undefined,
    callback: (
      error: Error | null,
      allowed?: boolean | string | RegExp | (string | RegExp)[],
    ) => void,
  ) => callback(null, isAllowedOrigin(origin, configuredOrigins));

  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept'],
    maxAge: 86_400,
  });

  const openApiConfig = new DocumentBuilder()
    .setTitle('Mi Bohío API')
    .setDescription(
      'API de Mi Bohío. El documento OpenAPI se publica en /openapi.json.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'BearerAuth',
    )
    .build();

  const documentFactory = () => {
    const document = SwaggerModule.createDocument(app, openApiConfig);
    document.paths['/openapi.json'] = {
      get: {
        summary: 'Documento OpenAPI',
        description: 'Especificación OpenAPI de esta API.',
        responses: {
          '200': {
            description: 'Documento OpenAPI en formato JSON.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  additionalProperties: true,
                },
              },
            },
          },
        },
      },
    };

    return document;
  };

  SwaggerModule.setup('docs', app, documentFactory, {
    jsonDocumentUrl: 'openapi.json',
    customSiteTitle: 'Mi Bohío API — OpenAPI',
  });
}
