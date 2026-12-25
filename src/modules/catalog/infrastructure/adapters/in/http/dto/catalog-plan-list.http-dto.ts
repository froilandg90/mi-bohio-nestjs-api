import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CatalogPlanHttpDto {
  @ApiProperty({ example: 'FREE' })
  plan!: string;

  @ApiPropertyOptional({ example: 'Gratis' })
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  advantages?: string[];

  @ApiPropertyOptional()
  visible?: boolean;

  @ApiPropertyOptional({ nullable: true, example: 4 })
  publicationAllowance?: number | null;

  @ApiProperty({ type: Object })
  capabilities!: Record<string, unknown>;
}

export class CatalogPlanListHttpDto {
  @ApiProperty({ type: [CatalogPlanHttpDto] })
  data!: CatalogPlanHttpDto[];
}
