import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { DwellingsModule } from './modules/dwellings/dwellings.module.js';
import { MobileAppVersionModule } from './modules/mobile-app-version/mobile-app-version.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { UserAccountModule } from './modules/user-account/user-account.module.js';
import { AppConfigModule } from './shared/infrastructure/config/app-config.module.js';
import { DatabaseModule } from './shared/infrastructure/database/database.module.js';
import { HealthModule } from './shared/infrastructure/health/health.module.js';
import { DomainExceptionFilter } from './shared/infrastructure/http/filters/domain-exception.filter.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'mibohio-api',
      http: {
        getUserId: (req) => req.user?.id ?? 'anonymous',
        ignore: [
          { method: 'GET', path: '/health' },
          { method: 'GET', path: '/ready' },
        ],
      },
    }),
    AppConfigModule,
    DatabaseModule,
    HealthModule,
    MobileAppVersionModule,
    CatalogModule,
    AuthModule,
    DwellingsModule,
    NotificationsModule,
    UserAccountModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
  ],
})
export class AppModule {}
