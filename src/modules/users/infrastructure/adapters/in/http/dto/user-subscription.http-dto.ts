import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class PublicationCapabilitiesHttpDto {
  @ApiProperty({ nullable: true, example: 1 })
  included!: number | null;

  @ApiProperty()
  unlimited!: boolean;

  @ApiPropertyOptional({ example: 30 })
  periodDays?: number;

  @ApiPropertyOptional({ example: 15 })
  visibleWindowDays?: number;
}

class SubscriptionCapabilitiesHttpDto {
  @ApiProperty({ type: PublicationCapabilitiesHttpDto })
  publications!: PublicationCapabilitiesHttpDto;
}

export class UserSubscriptionHttpDto {
  @ApiProperty({ example: 'FREE' })
  plan!: string;

  @ApiProperty({ example: 'ACTIVE' })
  status!: string;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  startedAt?: Date;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  expiresAt?: Date;

  @ApiProperty({ type: [Object] })
  ads!: unknown[];

  @ApiProperty({ type: SubscriptionCapabilitiesHttpDto })
  capabilities!: SubscriptionCapabilitiesHttpDto;

  @ApiProperty()
  eligibleForPush!: boolean;
}
