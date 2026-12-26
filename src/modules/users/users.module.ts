import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/catalog.module.js';
import { PLAN_CAPABILITIES_LOOKUP_PORT } from './application/ports/out/plan-capabilities-lookup.port.js';
import { GetUserProfileUseCase } from './application/use-cases/get-user-profile.use-case.js';
import { GetUserSubscriptionUseCase } from './application/use-cases/get-user-subscription.use-case.js';
import { UpdateUserProfileUseCase } from './application/use-cases/update-user-profile.use-case.js';
import { RegisterUserFcmTokenUseCase } from './application/use-cases/register-user-fcm-token.use-case.js';
import { RemoveUserFcmTokenUseCase } from './application/use-cases/remove-user-fcm-token.use-case.js';
import { DeleteUserRecordUseCase } from './application/use-cases/delete-user-record.use-case.js';
import {
  CreateUnverifiedUserUseCase,
} from './application/use-cases/create-unverified-user.use-case.js';
import { FindUserByEmailForAuthUseCase } from './application/use-cases/find-user-by-email-for-auth.use-case.js';
import { FindUserForAuthUseCase } from './application/use-cases/find-user-for-auth.use-case.js';
import { UpdateUserPasswordHashUseCase } from './application/use-cases/update-user-password-hash.use-case.js';
import { VerifyUserEmailUseCase } from './application/use-cases/verify-user-email.use-case.js';
import { UsersController } from './infrastructure/adapters/in/http/users.controller.js';
import {
  UserOrmEntity,
  UserSchema,
} from './infrastructure/adapters/out/persistence/entities/user.schema.js';
import { InProcessPlanCapabilitiesAdapter } from './infrastructure/adapters/out/catalog/in-process-plan-capabilities.adapter.js';
import { MongooseUserRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-user-repository.adapter.js';
import { USER_REPOSITORY_PORT } from './application/ports/out/user-repository.port.js';

@Module({
  imports: [
    CatalogModule,
    MongooseModule.forFeature([{ name: UserOrmEntity.name, schema: UserSchema }]),
  ],
  controllers: [UsersController],
  providers: [
    GetUserProfileUseCase,
    GetUserSubscriptionUseCase,
    UpdateUserProfileUseCase,
    RegisterUserFcmTokenUseCase,
    RemoveUserFcmTokenUseCase,
    DeleteUserRecordUseCase,
    FindUserForAuthUseCase,
    FindUserByEmailForAuthUseCase,
    CreateUnverifiedUserUseCase,
    UpdateUserPasswordHashUseCase,
    VerifyUserEmailUseCase,
    {
      provide: USER_REPOSITORY_PORT,
      useClass: MongooseUserRepositoryAdapter,
    },
    {
      provide: PLAN_CAPABILITIES_LOOKUP_PORT,
      useClass: InProcessPlanCapabilitiesAdapter,
    },
  ],
  exports: [
    GetUserSubscriptionUseCase,
    FindUserForAuthUseCase,
    FindUserByEmailForAuthUseCase,
    CreateUnverifiedUserUseCase,
    UpdateUserPasswordHashUseCase,
    VerifyUserEmailUseCase,
    DeleteUserRecordUseCase,
  ],
})
export class UsersModule {}
