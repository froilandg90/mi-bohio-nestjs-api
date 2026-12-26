import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ThrottlerGuard,
  ThrottlerModule,
} from '@nestjs/throttler';
import { UsersModule } from '../users/users.module.js';
import { AUTH_EMAIL_SENDER_PORT } from './application/ports/out/auth-email-sender.port.js';
import { AUTH_USER_IDENTITY_PORT } from './application/ports/out/auth-user-identity.port.js';
import { PASSWORD_HASHER_PORT } from './application/ports/out/password-hasher.port.js';
import { TOKEN_SERVICE_PORT } from './application/ports/out/token-service.port.js';
import { VERIFICATION_TOKEN_REPOSITORY_PORT } from './application/ports/out/verification-token-repository.port.js';
import { PASSWORD_RESET_TOKEN_REPOSITORY_PORT } from './application/ports/out/password-reset-token-repository.port.js';
import { ChangePasswordUseCase } from './application/use-cases/change-password.use-case.js';
import { GetVerificationStatusUseCase } from './application/use-cases/get-verification-status.use-case.js';
import { LoginUserUseCase } from './application/use-cases/login-user.use-case.js';
import { RegisterUserUseCase } from './application/use-cases/register-user.use-case.js';
import { ResetPasswordUseCase } from './application/use-cases/reset-password.use-case.js';
import { ResendVerificationOtpUseCase } from './application/use-cases/resend-verification-otp.use-case.js';
import { ValidateVerificationOtpUseCase } from './application/use-cases/validate-verification-otp.use-case.js';
import { DeleteUserAuthTokensUseCase } from './application/use-cases/delete-user-auth-tokens.use-case.js';
import { AuthController } from './infrastructure/adapters/in/http/auth.controller.js';
import { UsersPasswordController } from './infrastructure/adapters/in/http/users-password.controller.js';
import { UsersVerificationController } from './infrastructure/adapters/in/http/users-verification.controller.js';
import { JwtAuthGuard } from './infrastructure/adapters/in/http/guards/jwt-auth.guard.js';
import { JoseTokenServiceAdapter } from './infrastructure/adapters/out/jwt/jose-token-service.adapter.js';
import { EmailTemplateRenderer } from './infrastructure/adapters/out/mail/email-template.renderer.js';
import { ResendAuthEmailAdapter } from './infrastructure/adapters/out/mail/resend-auth-email.adapter.js';
import {
  VerificationTokenOrmEntity,
  VerificationTokenSchema,
} from './infrastructure/adapters/out/persistence/entities/verification-token.schema.js';
import {
  PasswordResetTokenOrmEntity,
  PasswordResetTokenSchema,
} from './infrastructure/adapters/out/persistence/entities/password-reset-token.schema.js';
import { MongoosePasswordResetTokenRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-password-reset-token-repository.adapter.js';
import { MongooseVerificationTokenRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-verification-token-repository.adapter.js';
import { BcryptPasswordHasherAdapter } from './infrastructure/adapters/out/security/bcrypt-password-hasher.adapter.js';
import { InProcessUserIdentityAdapter } from './infrastructure/adapters/out/users/in-process-user-identity.adapter.js';
import { MongooseAuthAccountDataCleanupAdapter } from './infrastructure/adapters/out/persistence/mongoose-auth-account-data-cleanup.adapter.js';
import { AUTH_ACCOUNT_DATA_CLEANUP_PORT } from './application/ports/out/auth-account-data-cleanup.port.js';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      {
        name: PasswordResetTokenOrmEntity.name,
        schema: PasswordResetTokenSchema,
      },
      {
        name: VerificationTokenOrmEntity.name,
        schema: VerificationTokenSchema,
      },
    ]),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 100,
      },
    ]),
  ],
  controllers: [
    AuthController,
    UsersPasswordController,
    UsersVerificationController,
  ],
  providers: [
    LoginUserUseCase,
    RegisterUserUseCase,
    ResetPasswordUseCase,
    ChangePasswordUseCase,
    GetVerificationStatusUseCase,
    ResendVerificationOtpUseCase,
    ValidateVerificationOtpUseCase,
    DeleteUserAuthTokensUseCase,
    {
      provide: AUTH_ACCOUNT_DATA_CLEANUP_PORT,
      useClass: MongooseAuthAccountDataCleanupAdapter,
    },
    {
      provide: AUTH_USER_IDENTITY_PORT,
      useClass: InProcessUserIdentityAdapter,
    },
    {
      provide: PASSWORD_HASHER_PORT,
      useClass: BcryptPasswordHasherAdapter,
    },
    {
      provide: TOKEN_SERVICE_PORT,
      useClass: JoseTokenServiceAdapter,
    },
    {
      provide: VERIFICATION_TOKEN_REPOSITORY_PORT,
      useClass: MongooseVerificationTokenRepositoryAdapter,
    },
    {
      provide: PASSWORD_RESET_TOKEN_REPOSITORY_PORT,
      useClass: MongoosePasswordResetTokenRepositoryAdapter,
    },
    {
      provide: AUTH_EMAIL_SENDER_PORT,
      useClass: ResendAuthEmailAdapter,
    },
    EmailTemplateRenderer,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
  exports: [DeleteUserAuthTokensUseCase],
})
export class AuthModule {}
