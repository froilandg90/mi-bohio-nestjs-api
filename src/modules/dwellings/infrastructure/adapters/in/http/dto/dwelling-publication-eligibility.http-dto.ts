import { ApiProperty } from '@nestjs/swagger';

export class DwellingPublicationEligibilityHttpDto {
  @ApiProperty()
  covered!: boolean;

  @ApiProperty({
    enum: ['PLAN_LIMIT_REACHED', 'FREE_COVERAGE_UNAVAILABLE'],
    nullable: true,
  })
  reason!: 'PLAN_LIMIT_REACHED' | 'FREE_COVERAGE_UNAVAILABLE' | null;

  @ApiProperty({ nullable: true, example: 1 })
  included!: number | null;

  @ApiProperty()
  unlimited!: boolean;

  @ApiProperty({ nullable: true, example: 50 })
  addonPrice!: number | null;

  @ApiProperty({ nullable: true, example: 'CUP' })
  addonCurrency!: string | null;
}
