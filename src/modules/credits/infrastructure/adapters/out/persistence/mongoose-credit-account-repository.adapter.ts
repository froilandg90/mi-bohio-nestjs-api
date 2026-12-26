import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { CreditAccountRepositoryPort } from '../../../../application/ports/out/credit-account-repository.port.js';
import type { CreditAccount } from '../../../../domain/entities/credit-account.entity.js';
import { CreditAccountOrmEntity } from './entities/credit-account.schema.js';

@Injectable()
export class MongooseCreditAccountRepositoryAdapter
  implements CreditAccountRepositoryPort
{
  constructor(
    @InjectModel(CreditAccountOrmEntity.name)
    private readonly model: Model<CreditAccountOrmEntity>,
  ) {}

  async findByUserId(userId: string): Promise<CreditAccount | null> {
    const row = await this.model
      .findOne({ userId })
      .select('userId balanceCredits')
      .lean()
      .exec();
    if (!row) {
      return null;
    }

    return {
      userId: row.userId,
      balanceCredits: row.balanceCredits,
    };
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.model.deleteOne({ userId }).exec();
  }
}
