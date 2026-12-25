import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({
  collection: 'searchpreferences',
  strict: false,
  versionKey: false,
  autoIndex: false,
})
export class SearchPreferenceOrmEntity {
  @Prop({ type: String })
  userId?: string;

  [key: string]: unknown;
}

export const SearchPreferenceSchema = SchemaFactory.createForClass(
  SearchPreferenceOrmEntity,
);
