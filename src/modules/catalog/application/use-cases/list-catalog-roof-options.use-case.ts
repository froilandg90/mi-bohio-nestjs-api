import { Inject, Injectable } from '@nestjs/common';
import { CATALOG_ROOF_OPTION_REPOSITORY_PORT } from '../ports/out/catalog-roof-option-repository.port.js';
import type { CatalogRoofOptionRepositoryPort } from '../ports/out/catalog-roof-option-repository.port.js';
import type { CatalogRoofOptionProps } from '../../domain/entities/catalog-roof-option.entity.js';

export interface ListCatalogRoofOptionsOutput {
  data: {
    materials: CatalogRoofOptionProps[];
    conditions: CatalogRoofOptionProps[];
  };
}

@Injectable()
export class ListCatalogRoofOptionsUseCase {
  constructor(
    @Inject(CATALOG_ROOF_OPTION_REPOSITORY_PORT)
    private readonly repository: CatalogRoofOptionRepositoryPort,
  ) {}

  async execute(): Promise<ListCatalogRoofOptionsOutput> {
    const options = await this.repository.findEnabledOptions();
    return {
      data: {
        materials: options
          .filter((option) => option.toPrimitives().category === 'MATERIAL')
          .map((option) => option.toPrimitives()),
        conditions: options
          .filter((option) => option.toPrimitives().category === 'CONDITION')
          .map((option) => option.toPrimitives()),
      },
    };
  }
}
