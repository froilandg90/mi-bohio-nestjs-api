import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { MongoId } from '../../../../../../shared/domain/value-objects/mongo-id.vo.js';
import type {
  DwellingAccountDeletionRepositoryPort,
  OwnedDwellingDeletionData,
} from '../../../../application/ports/out/dwelling-account-deletion.port.js';
import { DwellingOrmEntity } from './entities/dwelling.schema.js';
import { Types, type Connection, type Model } from 'mongoose';

@Injectable()
export class MongooseDwellingAccountDeletionAdapter
  implements DwellingAccountDeletionRepositoryPort
{
  constructor(
    @InjectModel(DwellingOrmEntity.name)
    private readonly dwellings: Model<DwellingOrmEntity>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async findOwnedDeletionData(
    userId: string,
  ): Promise<OwnedDwellingDeletionData> {
    const rows = (await this.dwellings
      .find({ 'user.id': userId } as never)
      .select('_id details.external_id')
      .lean()
      .exec()) as unknown as Array<{
      _id: Types.ObjectId;
      details?: Array<{ external_id?: unknown }>;
    }>;
    const imageIds = new Set<string>();

    for (const row of rows) {
      for (const detail of row.details ?? []) {
        if (
          typeof detail.external_id === 'string' &&
          detail.external_id.length > 0
        ) {
          imageIds.add(detail.external_id);
        }
      }
    }

    return {
      dwellingIds: rows.map((row) => row._id.toString()),
      imageIds: [...imageIds],
    };
  }

  async deleteOwnedData(
    userId: string,
    dwellingIds: string[],
  ): Promise<void> {
    const userObjectId = new Types.ObjectId(MongoId.create(userId).value);
    const dwellingObjectIds = dwellingIds.map(
      (id) => new Types.ObjectId(MongoId.create(id).value),
    );
    const likesByUser = await this.connection
      .collection('dwellinglikes')
      .find({
        userId: userObjectId,
        dwellingId: { $nin: dwellingObjectIds },
      })
      .project({ dwellingId: 1 })
      .toArray();
    const likedDwellingIds = [
      ...new Set(likesByUser.map((like) => String(like.dwellingId))),
    ];

    await Promise.all(
      likedDwellingIds.map((id) =>
        this.dwellings
          .updateOne(
            { _id: new Types.ObjectId(MongoId.create(id).value) } as never,
            { $inc: { likesCount: -1 } } as never,
          )
          .exec(),
      ),
    );

    await Promise.all([
      this.connection.collection('dwellinglikes').deleteMany({
        $or: [
          { dwellingId: { $in: dwellingObjectIds } },
          { userId: userObjectId },
        ],
      }),
      this.connection.collection('dwellingviews').deleteMany({
        $or: [
          { dwellingId: { $in: dwellingObjectIds } },
          { userId: userObjectId },
        ],
      }),
      this.dwellings.deleteMany({ 'user.id': userId } as never).exec(),
    ]);
  }
}
