import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<UserOrmEntity>;

@Schema({
  collection: 'users',
  strict: false,
  versionKey: false,
  autoIndex: false,
})
export class UserOrmEntity {
  @Prop({ type: String, required: true, unique: true })
  email!: string;

  @Prop({ type: String, required: true })
  password!: string;

  @Prop({ type: String })
  name?: string;

  @Prop({ type: String })
  surname?: string;

  @Prop({ type: String })
  phone?: string;

  @Prop({ type: String })
  address?: string;

  @Prop({ type: Boolean, default: true })
  isActive?: boolean;

  @Prop({ type: [String], default: [] })
  fcmTokens!: string[];

  @Prop({ type: Object, default: undefined })
  subscription?: Record<string, unknown>;
}

export const UserSchema = SchemaFactory.createForClass(UserOrmEntity);
