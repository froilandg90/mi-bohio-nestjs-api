import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { APP_VERSION_POLICY_REPOSITORY_PORT } from './application/ports/out/app-version-policy-repository.port.js';
import { GetAppVersionPolicyUseCase } from './application/use-cases/get-app-version-policy.use-case.js';
import { MobileAppVersionController } from './infrastructure/adapters/in/http/mobile-app-version.controller.js';
import {
  AppVersionPolicyOrmEntity,
  AppVersionPolicySchema,
} from './infrastructure/adapters/out/persistence/entities/app-version-policy.schema.js';
import { MongooseAppVersionPolicyRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-app-version-policy-repository.adapter.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: AppVersionPolicyOrmEntity.name,
        schema: AppVersionPolicySchema,
      },
    ]),
  ],
  controllers: [MobileAppVersionController],
  providers: [
    GetAppVersionPolicyUseCase,
    {
      provide: APP_VERSION_POLICY_REPOSITORY_PORT,
      useClass: MongooseAppVersionPolicyRepositoryAdapter,
    },
  ],
})
export class MobileAppVersionModule {}
