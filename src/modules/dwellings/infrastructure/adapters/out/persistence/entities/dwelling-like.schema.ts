import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type Types } from 'mongoose';

export type DwellingLikeDocument = DwellingLikeOrmEntity & {
  _id: Types.ObjectId;
};

@Schema({
  collection: 'dwellinglikes',
  strict: true,
  versionKey: false,
  autoIndex: false,
  timestamps: { createdAt: 'createdAt', updatedAt: false },
})
export class DwellingLikeOrmEntity {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  dwellingId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  userId!: Types.ObjectId;

  @Prop({ type: Date })
  createdAt?: Date;
}

export const DwellingLikeSchema =
  SchemaFactory.createForClass(DwellingLikeOrmEntity);

DwellingLikeSchema.index(
  { dwellingId: 1, userId: 1 },
  { unique: true, name: 'uniq_dwellinglikes_dwellingId_userId' },
);
