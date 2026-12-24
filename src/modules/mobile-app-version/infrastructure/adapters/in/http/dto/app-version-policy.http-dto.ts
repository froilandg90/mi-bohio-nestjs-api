import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class AppReleaseHttpDto {
  @ApiProperty({ example: '1.1.0' })
  version!: string;

  @ApiProperty({ example: 10 })
  build!: number;
}

export class AppVersionPolicyHttpDto {
  @ApiProperty({ enum: ['android', 'ios'], example: 'android' })
  platform!: 'android' | 'ios';

  @ApiProperty({ example: true })
  enabled!: boolean;

  @ApiPropertyOptional({ type: AppReleaseHttpDto })
  latest?: AppReleaseHttpDto;

  @ApiPropertyOptional({ type: AppReleaseHttpDto })
  minimumSupported?: AppReleaseHttpDto;

  @ApiPropertyOptional({ example: 'https://play.google.com/store/apps/details?id=org.mibohio.app' })
  updateUrl?: string;

  @ApiPropertyOptional({ example: 'Hay una actualización disponible.' })
  optionalMessage?: string;

  @ApiPropertyOptional({ example: 'Actualiza para continuar.' })
  requiredMessage?: string;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  updatedAt?: string;
}
