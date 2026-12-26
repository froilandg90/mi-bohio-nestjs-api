import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { MongoId } from '../../../../../../shared/domain/value-objects/mongo-id.vo.js';
import type { UserRepositoryPort } from '../../../../application/ports/out/user-repository.port.js';
import { User } from '../../../../domain/entities/user.entity.js';
import type { UserProfileUpdate } from '../../../../domain/entities/user.entity.js';
import { UserAlreadyExistsError } from '../../../../domain/errors/user.errors.js';
import { UserOrmEntity } from './entities/user.schema.js';
import { UserPersistenceMapper } from './mappers/user-persistence.mapper.js';

@Injectable()
export class MongooseUserRepositoryAdapter implements UserRepositoryPort {
  constructor(
    @InjectModel(UserOrmEntity.name)
    private readonly model: Model<UserOrmEntity>,
  ) {}

  async findById(id: string): Promise<User | null> {
    const mongoId = MongoId.create(id);
    const row = await this.model
      .findById(new Types.ObjectId(mongoId.value))
      .lean()
      .exec();
    return row
      ? UserPersistenceMapper.toDomain(
          row as Parameters<typeof UserPersistenceMapper.toDomain>[0],
        )
      : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.model
      .findOne({ email: { $regex: `^${escapeRegex(email.trim())}$`, $options: 'i' } })
      .lean()
      .exec();
    return row
      ? UserPersistenceMapper.toDomain(
          row as Parameters<typeof UserPersistenceMapper.toDomain>[0],
        )
      : null;
  }

  async createUnverified(input: {
    email: string;
    passwordHash: string;
    now: Date;
  }): Promise<User> {
    const user = User.createUnverified(input);
    try {
      const created = await this.model.create({
        email: user.email,
        password: input.passwordHash,
        isActive: false,
        fcmTokens: [],
        subscription: { ...user.subscription },
      });
      return UserPersistenceMapper.toDomain(
        created.toObject() as Parameters<
          typeof UserPersistenceMapper.toDomain
        >[0],
      );
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new UserAlreadyExistsError();
      }
      throw error;
    }
  }

  async save(user: User): Promise<void> {
    if (!user.id) {
      throw new Error('Cannot persist a user without an id');
    }
    const mongoId = MongoId.create(user.id);

    await this.model
      .updateOne(
        { _id: new Types.ObjectId(mongoId.value) },
        { $set: UserPersistenceMapper.toPersistence(user) },
      )
      .exec();
  }

  async savePassword(user: User): Promise<boolean> {
    if (!user.id || !user.passwordHash) {
      throw new Error('Cannot persist a password without a user id and hash');
    }
    const mongoId = MongoId.create(user.id);
    const result = await this.model
      .updateOne(
        { _id: new Types.ObjectId(mongoId.value) },
        { $set: { password: user.passwordHash } },
      )
      .exec();
    return result.matchedCount > 0;
  }

  async verifyEmail(id: string): Promise<boolean> {
    const mongoId = MongoId.create(id);
    const result = await this.model
      .updateOne(
        { _id: new Types.ObjectId(mongoId.value) },
        { $set: { isActive: true } },
      )
      .exec();
    return result.matchedCount > 0;
  }

  async updateProfile(
    id: string,
    changes: UserProfileUpdate,
  ): Promise<boolean> {
    const mongoId = MongoId.create(id);
    const result = await this.model
      .updateOne(
        { _id: new Types.ObjectId(mongoId.value) },
        { $set: UserPersistenceMapper.profileUpdateToPersistence(changes) },
      )
      .exec();
    return result.matchedCount > 0;
  }

  async addFcmToken(id: string, token: string): Promise<boolean> {
    const mongoId = MongoId.create(id);
    const result = await this.model
      .updateOne(
        { _id: new Types.ObjectId(mongoId.value) },
        { $addToSet: { fcmTokens: token } },
      )
      .exec();
    return result.matchedCount > 0;
  }

  async removeFcmToken(id: string, token: string): Promise<boolean> {
    const mongoId = MongoId.create(id);
    const result = await this.model
      .updateOne(
        { _id: new Types.ObjectId(mongoId.value) },
        { $pull: { fcmTokens: token } },
      )
      .exec();
    return result.matchedCount > 0;
  }

  async deleteById(id: string): Promise<boolean> {
    const mongoId = MongoId.create(id);
    const result = await this.model
      .deleteOne({ _id: new Types.ObjectId(mongoId.value) })
      .exec();
    return result.deletedCount > 0;
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
