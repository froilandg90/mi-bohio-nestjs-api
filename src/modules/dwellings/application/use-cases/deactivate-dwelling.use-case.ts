import { Inject, Injectable } from '@nestjs/common';
import type { DwellingListing } from '../../domain/entities/dwelling-listing.entity.js';
import {
  DwellingForbiddenError,
  DwellingNotFoundError,
} from '../../domain/errors/dwelling.errors.js';
import { DWELLING_MUTATION_REPOSITORY_PORT } from '../ports/out/dwelling-mutation-repository.port.js';
import type { DwellingMutationRepositoryPort } from '../ports/out/dwelling-mutation-repository.port.js';

@Injectable()
export class DeactivateDwellingUseCase {
  constructor(
    @Inject(DWELLING_MUTATION_REPOSITORY_PORT)
    private readonly dwellingRepository: DwellingMutationRepositoryPort,
  ) {}

  async execute(input: {
    dwellingId: string;
    userId: string;
  }): Promise<DwellingListing> {
    const dwelling = await this.dwellingRepository.findById(input.dwellingId);
    if (!dwelling) {
      throw new DwellingNotFoundError(input.dwellingId);
    }
    if (dwelling.toPrimitives().user.id !== input.userId) {
      throw new DwellingForbiddenError();
    }

    const updated = await this.dwellingRepository.updateOwned(
      input.dwellingId,
      input.userId,
      { publicationStatus: 'INACTIVE' },
    );
    if (!updated) {
      throw new DwellingNotFoundError(input.dwellingId);
    }
    return updated;
  }
}
