import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type {
  DwellingLikeRepositoryPort,
  DwellingLikeState,
} from '../../../../application/ports/out/dwelling-interaction.port.js';
import { DwellingOrmEntity } from './entities/dwelling.schema.js';
import { DwellingLikeOrmEntity } from './entities/dwelling-like.schema.js';
import { DwellingInteractionConflictError } from '../../../../domain/errors/dwelling.errors.js';

@Injectable()
export class MongooseDwellingLikeRepositoryAdapter
  implements DwellingLikeRepositoryPort
{
  constructor(
    @InjectModel(DwellingLikeOrmEntity.name)
    private readonly likes: Model<DwellingLikeOrmEntity>,
    @InjectModel(DwellingOrmEntity.name)
    private readonly dwellings: Model<DwellingOrmEntity>,
  ) {}

  async getLikeState(
    dwellingId: string,
    userId: string,
  ): Promise<DwellingLikeState> {
    const [like, dwelling] = await Promise.all([
      this.likes.exists({ dwellingId, userId } as never).exec(),
      this.dwellings
        .findById(dwellingId)
        .select({ likesCount: 1 })
        .lean()
        .exec(),
    ]);
    return {
      liked: Boolean(like),
      likesCount: Number(dwelling?.likesCount ?? 0),
    };
  }

  async toggleLike(
    dwellingId: string,
    userId: string,
  ): Promise<DwellingLikeState> {
    const filter = { dwellingId, userId };
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const previous = await this.likes
        .findOneAndDelete(filter as never)
        .exec();
      if (previous) {
        return {
          liked: false,
          likesCount: await this.adjustCount(dwellingId, -1),
        };
      }

      try {
        await this.likes.create(filter);
        return {
          liked: true,
          likesCount: await this.adjustCount(dwellingId, 1),
        };
      } catch (error) {
        if (!isDuplicateKeyError(error)) {
          throw error;
        }
      }
    }
    throw new DwellingInteractionConflictError();
  }

  private async adjustCount(dwellingId: string, delta: 1 | -1): Promise<number> {
    const dwelling = await this.dwellings
      .findByIdAndUpdate(
        dwellingId,
        { $inc: { likesCount: delta } },
        { returnDocument: 'after', projection: { likesCount: 1 } },
      )
      .lean()
      .exec();
    return Number(dwelling?.likesCount ?? 0);
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
