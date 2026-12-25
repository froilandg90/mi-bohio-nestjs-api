import { ApiProperty } from '@nestjs/swagger';

export class NotificationRecordListHttpDto {
  @ApiProperty({ type: [Object] })
  data!: Record<string, unknown>[];
}
