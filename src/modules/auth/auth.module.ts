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
import { GetVerificationStatusUseCase } from './application/use-cases/get-verification-status.use-case.js';
import { LoginUserUseCase } from './application/use-cases/login-user.use-case.js';
import { RegisterUserUseCase } from './application/use-cases/register-user.use-case.js';
import { AuthController } from './infrastructure/adapters/in/http/auth.controller.js';
import { JwtAuthGuard } from './infrastructure/adapters/in/http/guards/jwt-auth.guard.js';
import { JoseTokenServiceAdapter } from './infrastructure/adapters/out/jwt/jose-token-service.adapter.js';
import { EmailTemplateRenderer } from './infrastructure/adapters/out/mail/email-template.renderer.js';
import { ResendAuthEmailAdapter } from './infrastructure/adapters/out/mail/resend-auth-email.adapter.js';
import {
  VerificationTokenOrmEntity,
  VerificationTokenSchema,
} from './infrastructure/adapters/out/persistence/entities/verification-token.schema.js';
import { MongooseVerificationTokenRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-verification-token-repository.adapter.js';
import { BcryptPasswordHasherAdapter } from './infrastructure/adapters/out/security/bcrypt-password-hasher.adapter.js';
import { InProcessUserIdentityAdapter } from './infrastructure/adapters/out/users/in-process-user-identity.adapter.js';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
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
  controllers: [AuthController],
  providers: [
    LoginUserUseCase,
    RegisterUserUseCase,
    GetVerificationStatusUseCase,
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
})
export class AuthModule {}
