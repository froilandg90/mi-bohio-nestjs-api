import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({
  collection: 'notification_deliveries',
  strict: false,
  versionKey: false,
  autoIndex: false,
})
export class NotificationDeliveryOrmEntity {
  @Prop({ type: String })
  userId?: string;

  [key: string]: unknown;
}

export const NotificationDeliverySchema = SchemaFactory.createForClass(
  NotificationDeliveryOrmEntity,
);
