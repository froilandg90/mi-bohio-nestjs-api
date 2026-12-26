import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import type { DwellingReportReason } from '../../../../../domain/entities/dwelling-report.entity.js';

export class DwellingReportHttpDto {
  @ApiProperty({ example: '66f000000000000000000001' })
  id!: string;

  @ApiProperty({ example: '66f000000000000000000002' })
  dwellingId!: string;

  @ApiProperty({ type: Object })
  dwellingOwner!: Record<string, unknown>;

  @ApiProperty({ type: Object })
  reporter!: Record<string, unknown>;

  @ApiProperty({ enum: ['ESTAFA', 'LINK EXTERNO NO EXISTE', 'NO DISPONIBLE', 'OTROS'] })
  reason!: DwellingReportReason;

  @ApiPropertyOptional({ example: 'Ya fue vendida' })
  description?: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

export class DeleteDwellingHttpDto {
  @ApiProperty({ example: 'Vivienda eliminada correctamente' })
  message!: string;
}
