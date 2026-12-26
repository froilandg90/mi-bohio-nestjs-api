import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { MongoId } from '../../../../../../shared/domain/value-objects/mongo-id.vo.js';
import type { PasswordResetTokenRepositoryPort } from '../../../../application/ports/out/password-reset-token-repository.port.js';
import { PasswordResetToken } from '../../../../domain/entities/password-reset-token.entity.js';
import { PasswordResetTokenOrmEntity } from './entities/password-reset-token.schema.js';

@Injectable()
export class MongoosePasswordResetTokenRepositoryAdapter
  implements PasswordResetTokenRepositoryPort
{
  constructor(
    @InjectModel(PasswordResetTokenOrmEntity.name)
    private readonly model: Model<PasswordResetTokenOrmEntity>,
  ) {}

  async replaceForUser(
    userId: string,
    token: PasswordResetToken,
  ): Promise<void> {
    const objectId = this.toObjectId(userId);
    await this.model.deleteMany({ userId: objectId }).exec();
    await this.model.create({
      userId: objectId,
      token: token.token,
      expiresAt: token.expiresAt,
    });
  }

  async consumeForUser(
    userId: string,
    token: string,
  ): Promise<PasswordResetToken | null> {
    const row = await this.model
      .findOneAndDelete({
        userId: this.toObjectId(userId),
        token,
      })
      .select('userId token expiresAt')
      .lean()
      .exec();
    if (!row) {
      return null;
    }

    return PasswordResetToken.create({
      userId: row.userId.toString(),
      token: row.token,
      expiresAt: row.expiresAt,
    });
  }

  async deleteForUser(userId: string): Promise<void> {
    await this.model.deleteMany({ userId: this.toObjectId(userId) }).exec();
  }

  private toObjectId(userId: string): Types.ObjectId {
    return new Types.ObjectId(MongoId.create(userId).value);
  }
}
