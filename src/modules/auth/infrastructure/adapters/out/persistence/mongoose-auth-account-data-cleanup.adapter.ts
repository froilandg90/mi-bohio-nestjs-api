import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { MongoId } from '../../../../../../shared/domain/value-objects/mongo-id.vo.js';
import type { AuthAccountDataCleanupPort } from '../../../../application/ports/out/auth-account-data-cleanup.port.js';
import { PasswordResetTokenOrmEntity } from './entities/password-reset-token.schema.js';
import { VerificationTokenOrmEntity } from './entities/verification-token.schema.js';

@Injectable()
export class MongooseAuthAccountDataCleanupAdapter
  implements AuthAccountDataCleanupPort
{
  constructor(
    @InjectModel(VerificationTokenOrmEntity.name)
    private readonly verificationTokens: Model<VerificationTokenOrmEntity>,
    @InjectModel(PasswordResetTokenOrmEntity.name)
    private readonly passwordResetTokens: Model<PasswordResetTokenOrmEntity>,
  ) {}

  async deleteTokensForUser(userId: string): Promise<void> {
    const objectId = new Types.ObjectId(MongoId.create(userId).value);
    await Promise.all([
      this.verificationTokens.deleteMany({ userId: objectId }).exec(),
      this.passwordResetTokens.deleteMany({ userId: objectId }).exec(),
    ]);
  }
}
