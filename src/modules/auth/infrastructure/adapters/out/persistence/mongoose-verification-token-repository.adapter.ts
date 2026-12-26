import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { MongoId } from '../../../../../../shared/domain/value-objects/mongo-id.vo.js';
import type { VerificationTokenRepositoryPort } from '../../../../application/ports/out/verification-token-repository.port.js';
import { VerificationToken } from '../../../../domain/entities/verification-token.entity.js';
import { VerificationTokenOrmEntity } from './entities/verification-token.schema.js';

@Injectable()
export class MongooseVerificationTokenRepositoryAdapter
  implements VerificationTokenRepositoryPort
{
  constructor(
    @InjectModel(VerificationTokenOrmEntity.name)
    private readonly model: Model<VerificationTokenOrmEntity>,
  ) {}

  async replaceForUser(
    userId: string,
    token: VerificationToken,
  ): Promise<void> {
    const objectId = this.toObjectId(userId);
    await this.model.deleteMany({ userId: objectId }).exec();
    await this.model.create({
      userId: objectId,
      token: token.token,
      expiresAt: token.expiresAt,
    });
  }

  async findByUserId(userId: string): Promise<VerificationToken | null> {
    const row = await this.model
      .findOne({ userId: this.toObjectId(userId) })
      .select('userId token expiresAt')
      .lean()
      .exec();
    if (!row) {
      return null;
    }

    return VerificationToken.create({
      userId: row.userId.toString(),
      token: row.token,
      expiresAt: row.expiresAt,
    });
  }

  async delete(token: VerificationToken): Promise<void> {
    await this.model.deleteOne(this.tokenFilter(token)).exec();
  }

  async consume(token: VerificationToken): Promise<boolean> {
    const result = await this.model
      .deleteOne(this.tokenFilter(token))
      .exec();
    return result.deletedCount > 0;
  }

  private tokenFilter(token: VerificationToken) {
    return {
      userId: this.toObjectId(token.userId),
      token: token.token,
      expiresAt: token.expiresAt,
    };
  }

  private toObjectId(userId: string): Types.ObjectId {
    return new Types.ObjectId(MongoId.create(userId).value);
  }
}
