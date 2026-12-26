import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CREDIT_ACCOUNT_REPOSITORY_PORT } from './application/ports/out/credit-account-repository.port.js';
import { DeleteUserCreditAccountUseCase } from './application/use-cases/delete-user-credit-account.use-case.js';
import { GetUserCreditBalanceUseCase } from './application/use-cases/get-user-credit-balance.use-case.js';
import {
  CreditAccountOrmEntity,
  CreditAccountSchema,
} from './infrastructure/adapters/out/persistence/entities/credit-account.schema.js';
import { MongooseCreditAccountRepositoryAdapter } from './infrastructure/adapters/out/persistence/mongoose-credit-account-repository.adapter.js';
import { CreditAccountController } from './infrastructure/adapters/in/http/credit-account.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CreditAccountOrmEntity.name, schema: CreditAccountSchema },
    ]),
  ],
  controllers: [CreditAccountController],
  providers: [
    GetUserCreditBalanceUseCase,
    DeleteUserCreditAccountUseCase,
    {
      provide: CREDIT_ACCOUNT_REPOSITORY_PORT,
      useClass: MongooseCreditAccountRepositoryAdapter,
    },
  ],
  exports: [GetUserCreditBalanceUseCase, DeleteUserCreditAccountUseCase],
})
export class CreditsModule {}
