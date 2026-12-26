import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type Types } from 'mongoose';

export type DwellingViewDocument = DwellingViewOrmEntity & {
  _id: Types.ObjectId;
};

@Schema({
  collection: 'dwellingviews',
  strict: true,
  versionKey: false,
  autoIndex: false,
  timestamps: { createdAt: 'createdAt', updatedAt: false },
})
export class DwellingViewOrmEntity {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  dwellingId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  userId!: Types.ObjectId;

  @Prop({ type: Date })
  createdAt?: Date;
}

export const DwellingViewSchema =
  SchemaFactory.createForClass(DwellingViewOrmEntity);

DwellingViewSchema.index(
  { dwellingId: 1, userId: 1 },
  { unique: true, name: 'uniq_dwellingviews_dwellingId_userId' },
);
