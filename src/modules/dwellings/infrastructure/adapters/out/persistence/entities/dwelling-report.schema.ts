import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type Types } from 'mongoose';

export type DwellingReportDocument = DwellingReportOrmEntity & {
  _id: Types.ObjectId;
};

@Schema({
  collection: 'dwelling_reports',
  strict: false,
  versionKey: false,
  autoIndex: false,
  timestamps: { createdAt: 'createdAt', updatedAt: false },
})
export class DwellingReportOrmEntity {
  @Prop({ type: String, required: true })
  dwellingId!: string;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  dwellingOwner!: Record<string, unknown>;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  reporter!: Record<string, unknown>;

  @Prop({ type: String, required: true })
  reason!: string;

  @Prop({ type: String })
  description?: string;
}

export const DwellingReportSchema = SchemaFactory.createForClass(
  DwellingReportOrmEntity,
);
