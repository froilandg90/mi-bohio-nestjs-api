import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type AppVersionPolicyDocument = HydratedDocument<AppVersionPolicyOrmEntity>;

@Schema({
  collection: 'mobile_app_version_policies',
  timestamps: true,
  versionKey: false,
})
export class AppVersionPolicyOrmEntity {
  @Prop({ type: String, enum: ['ANDROID', 'IOS'], required: true, unique: true })
  platform!: 'ANDROID' | 'IOS';

  @Prop({ type: Boolean, required: true, default: false })
  enabled!: boolean;

  @Prop({
    type: { version: { type: String, required: true }, build: { type: Number, required: true } },
    required: false,
  })
  latest?: { version: string; build: number };

  @Prop({
    type: { version: { type: String, required: true }, build: { type: Number, required: true } },
    required: false,
  })
  minimumSupported?: { version: string; build: number };

  @Prop({ type: String, required: false })
  updateUrl?: string;

  @Prop({ type: String, required: false })
  optionalMessage?: string;

  @Prop({ type: String, required: false })
  requiredMessage?: string;

  @Prop({ type: Object, required: false })
  updatedBy?: { id: string; name: string; email: string };

  createdAt?: Date;
  updatedAt?: Date;
}

export const AppVersionPolicySchema = SchemaFactory.createForClass(
  AppVersionPolicyOrmEntity,
);
