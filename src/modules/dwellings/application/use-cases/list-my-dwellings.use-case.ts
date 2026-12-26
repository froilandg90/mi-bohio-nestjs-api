import { Inject, Injectable } from '@nestjs/common';
import { DWELLING_LISTING_REPOSITORY_PORT } from '../ports/out/dwelling-listing-repository.port.js';
import type {
  DwellingListPage,
  DwellingListQuery,
  DwellingListingRepositoryPort,
} from '../ports/out/dwelling-listing-repository.port.js';

@Injectable()
export class ListMyDwellingsUseCase {
  constructor(
    @Inject(DWELLING_LISTING_REPOSITORY_PORT)
    private readonly repository: DwellingListingRepositoryPort,
  ) {}

  execute(
    ownerEmail: string,
    query: DwellingListQuery,
  ): Promise<DwellingListPage> {
    return this.repository.listOwnedByEmail(ownerEmail, query);
  }
}
