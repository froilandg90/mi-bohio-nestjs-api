import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types, type HydratedDocument } from 'mongoose';

export type VerificationTokenDocument =
  HydratedDocument<VerificationTokenOrmEntity>;

@Schema({
  collection: 'verificationtokens',
  timestamps: true,
  versionKey: false,
})
export class VerificationTokenOrmEntity {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true })
  token!: string;

  @Prop({ type: Date, required: true })
  expiresAt!: Date;
}

export const VerificationTokenSchema = SchemaFactory.createForClass(
  VerificationTokenOrmEntity,
);

VerificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
