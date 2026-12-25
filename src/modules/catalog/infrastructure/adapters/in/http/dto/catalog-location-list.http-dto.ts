import { ApiProperty } from '@nestjs/swagger';

export class CatalogLocationTownHttpDto {
  @ApiProperty({ example: 'Playa' })
  name!: string;

  @ApiProperty({ type: [String], example: ['Miramar', 'Siboney'] })
  divisions!: string[];
}

export class CatalogLocationHttpDto {
  @ApiProperty({ example: 'La Habana' })
  province!: string;

  @ApiProperty({ type: [CatalogLocationTownHttpDto] })
  towns!: CatalogLocationTownHttpDto[];
}

export class CatalogLocationListHttpDto {
  @ApiProperty({ type: [CatalogLocationHttpDto] })
  data!: CatalogLocationHttpDto[];
}
