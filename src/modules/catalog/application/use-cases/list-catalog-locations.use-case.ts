import { Inject, Injectable } from '@nestjs/common';
import { CATALOG_LOCATION_REPOSITORY_PORT } from '../ports/out/catalog-location-repository.port.js';
import type { CatalogLocationRepositoryPort } from '../ports/out/catalog-location-repository.port.js';
import type {
  CatalogLocationSnapshot,
} from '../../domain/entities/catalog-location.entity.js';

export interface ListCatalogLocationsInput {
  province?: string;
  town?: string;
}

export interface ListCatalogLocationsOutput {
  data: CatalogLocationSnapshot[];
}

@Injectable()
export class ListCatalogLocationsUseCase {
  constructor(
    @Inject(CATALOG_LOCATION_REPOSITORY_PORT)
    private readonly repository: CatalogLocationRepositoryPort,
  ) {}

  async execute(
    input: ListCatalogLocationsInput,
  ): Promise<ListCatalogLocationsOutput> {
    const locations = await this.repository.findByProvince(input.province);
    const town = input.town;
    const filteredLocations = town === undefined
      ? locations
      : locations.flatMap((location) => {
          const matchingLocation = location.filterByTownName(town);
          return matchingLocation ? [matchingLocation] : [];
        });

    return {
      data: filteredLocations.map((location) => location.toPrimitives()),
    };
  }
}
