import { Schema, SchemaFactory } from '@nestjs/mongoose';
import type { Types } from 'mongoose';

export type DwellingDocument = DwellingOrmEntity & { _id: Types.ObjectId };

@Schema({
  collection: 'dwellings',
  strict: false,
  versionKey: false,
  autoIndex: false,
  timestamps: { createdAt: 'createdAt', updatedAt: false },
})
export class DwellingOrmEntity {
  [key: string]: unknown;
}

export const DwellingSchema = SchemaFactory.createForClass(DwellingOrmEntity);
