import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types, type HydratedDocument } from 'mongoose';

export type PasswordResetTokenDocument =
  HydratedDocument<PasswordResetTokenOrmEntity>;

@Schema({
  collection: 'passwordresettokens',
  timestamps: true,
  versionKey: false,
})
export class PasswordResetTokenOrmEntity {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true })
  token!: string;

  @Prop({ type: Date, required: true })
  expiresAt!: Date;
}

export const PasswordResetTokenSchema = SchemaFactory.createForClass(
  PasswordResetTokenOrmEntity,
);

PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
