import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CreditsModule } from '../credits/credits.module.js';
import { DwellingsModule } from '../dwellings/dwellings.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { UsersModule } from '../users/users.module.js';
import {
  ACCOUNT_AUTH_DATA_CLEANUP_PORT,
  ACCOUNT_CONTACT_MESSAGES_CLEANUP_PORT,
  ACCOUNT_CREDIT_PORT,
  ACCOUNT_DWELLINGS_CLEANUP_PORT,
  ACCOUNT_NOTIFICATIONS_CLEANUP_PORT,
  ACCOUNT_USER_PORT,
} from './application/ports/out/account-deletion.port.js';
import { DeleteUserAccountUseCase } from './application/use-cases/delete-user-account.use-case.js';
import { UserAccountController } from './infrastructure/adapters/in/http/user-account.controller.js';
import { AuthAccountAclAdapter } from './infrastructure/adapters/out/auth/auth-account-acl.adapter.js';
import { CreditsAccountAclAdapter } from './infrastructure/adapters/out/credits/credits-account-acl.adapter.js';
import { DwellingsAccountAclAdapter } from './infrastructure/adapters/out/dwellings/dwellings-account-acl.adapter.js';
import { NotificationsAccountAclAdapter } from './infrastructure/adapters/out/notifications/notifications-account-acl.adapter.js';
import { MongooseContactMessageCleanupAdapter } from './infrastructure/adapters/out/persistence/mongoose-contact-message-cleanup.adapter.js';
import { UsersAccountAclAdapter } from './infrastructure/adapters/out/users/users-account-acl.adapter.js';

@Module({
  imports: [
    UsersModule,
    CreditsModule,
    DwellingsModule,
    NotificationsModule,
    AuthModule,
  ],
  controllers: [UserAccountController],
  providers: [
    DeleteUserAccountUseCase,
    { provide: ACCOUNT_USER_PORT, useClass: UsersAccountAclAdapter },
    { provide: ACCOUNT_CREDIT_PORT, useClass: CreditsAccountAclAdapter },
    {
      provide: ACCOUNT_DWELLINGS_CLEANUP_PORT,
      useClass: DwellingsAccountAclAdapter,
    },
    {
      provide: ACCOUNT_NOTIFICATIONS_CLEANUP_PORT,
      useClass: NotificationsAccountAclAdapter,
    },
    {
      provide: ACCOUNT_AUTH_DATA_CLEANUP_PORT,
      useClass: AuthAccountAclAdapter,
    },
    {
      provide: ACCOUNT_CONTACT_MESSAGES_CLEANUP_PORT,
      useClass: MongooseContactMessageCleanupAdapter,
    },
  ],
})
export class UserAccountModule {}
