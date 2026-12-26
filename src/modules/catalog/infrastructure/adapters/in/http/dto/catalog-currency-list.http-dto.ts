import { ApiProperty } from '@nestjs/swagger';

export class CatalogCurrencyHttpDto {
  @ApiProperty({ example: 'CUP' })
  code!: string;

  @ApiProperty({ example: 'Peso cubano' })
  name!: string;

  @ApiProperty({ example: true })
  enabled!: boolean;
}

export class CatalogCurrencyListHttpDto {
  @ApiProperty({ type: [CatalogCurrencyHttpDto] })
  data!: CatalogCurrencyHttpDto[];
}
