import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserSubscriptionHttpDto } from './user-subscription.http-dto.js';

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

  @ApiProperty({ type: UserSubscriptionHttpDto })
  subscription!: UserSubscriptionHttpDto;
}
