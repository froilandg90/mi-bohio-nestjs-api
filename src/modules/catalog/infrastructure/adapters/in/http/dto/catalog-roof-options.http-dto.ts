import { ApiProperty } from '@nestjs/swagger';

export class CatalogRoofOptionHttpDto {
  @ApiProperty({ example: 'MATERIAL' })
  category!: string;

  @ApiProperty({ example: 'CONCRETO' })
  code!: string;

  @ApiProperty({ example: 'Concreto' })
  label!: string;

  @ApiProperty({ example: true })
  enabled!: boolean;
}

export class CatalogRoofOptionsDataHttpDto {
  @ApiProperty({ type: [CatalogRoofOptionHttpDto] })
  materials!: CatalogRoofOptionHttpDto[];

  @ApiProperty({ type: [CatalogRoofOptionHttpDto] })
  conditions!: CatalogRoofOptionHttpDto[];
}

export class CatalogRoofOptionsHttpDto {
  @ApiProperty({ type: CatalogRoofOptionsDataHttpDto })
  data!: CatalogRoofOptionsDataHttpDto;
}
