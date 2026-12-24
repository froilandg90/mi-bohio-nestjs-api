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

class SubscriptionHttpDto {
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

  @ApiProperty({ type: () => SubscriptionCapabilitiesHttpDto })
  capabilities!: {
    publications: PublicationCapabilitiesHttpDto;
  };

  @ApiProperty()
  eligibleForPush!: boolean;
}

class SubscriptionCapabilitiesHttpDto {
  @ApiProperty({ type: PublicationCapabilitiesHttpDto })
  publications!: PublicationCapabilitiesHttpDto;
}

export class UserProfileHttpDto {
  @ApiProperty({ example: '66f000000000000000000001' })
  id!: string;

  @ApiProperty({ example: 'persona@ejemplo.com' })
  email!: string;

  @ApiPropertyOptional()
  name?: string;

  @ApiPropertyOptional()
  surname?: string;

  @ApiPropertyOptional()
  phone?: string;

  @ApiPropertyOptional()
  address?: string;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty({ type: SubscriptionHttpDto })
  subscription!: SubscriptionHttpDto;
}
