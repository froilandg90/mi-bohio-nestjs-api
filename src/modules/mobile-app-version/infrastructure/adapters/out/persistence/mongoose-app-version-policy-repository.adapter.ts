import { InjectModel } from '@nestjs/mongoose';
import { Injectable } from '@nestjs/common';
import type { Model } from 'mongoose';
import type { AppVersionPolicyRepositoryPort } from '../../../../application/ports/out/app-version-policy-repository.port.js';
import type { MobilePlatform } from '../../../../domain/entities/app-version-policy.entity.js';
import {
  AppVersionPolicyOrmEntity,
} from './entities/app-version-policy.schema.js';
import { AppVersionPolicyPersistenceMapper } from './mappers/app-version-policy-persistence.mapper.js';

@Injectable()
export class MongooseAppVersionPolicyRepositoryAdapter
  implements AppVersionPolicyRepositoryPort
{
  constructor(
    @InjectModel(AppVersionPolicyOrmEntity.name)
    private readonly model: Model<AppVersionPolicyOrmEntity>,
  ) {}

  async findByPlatform(platform: MobilePlatform) {
    const row = await this.model
      .findOne({ platform })
      .lean<AppVersionPolicyOrmEntity>()
      .exec();
    return row ? AppVersionPolicyPersistenceMapper.toDomain(row) : null;
  }
}
