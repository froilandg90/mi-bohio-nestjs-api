import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({
  collection: 'credit_accounts',
  strict: false,
  versionKey: false,
  autoIndex: false,
  timestamps: true,
})
export class CreditAccountOrmEntity {
  @Prop({ type: String, required: true, unique: true })
  userId!: string;

  @Prop({ type: Number, required: true, default: 0, min: 0 })
  balanceCredits!: number;
}

export const CreditAccountSchema = SchemaFactory.createForClass(
  CreditAccountOrmEntity,
);
