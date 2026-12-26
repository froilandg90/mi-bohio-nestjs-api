import { Inject, Injectable } from '@nestjs/common';
import {
  DwellingForbiddenError,
  DwellingImageDeletionFailedError,
  DwellingNotFoundError,
} from '../../domain/errors/dwelling.errors.js';
import { DWELLING_MUTATION_REPOSITORY_PORT } from '../ports/out/dwelling-mutation-repository.port.js';
import type { DwellingMutationRepositoryPort } from '../ports/out/dwelling-mutation-repository.port.js';
import { DWELLING_IMAGE_STORAGE_PORT } from '../ports/out/dwelling-account-deletion.port.js';
import type { DwellingImageStoragePort } from '../ports/out/dwelling-account-deletion.port.js';

@Injectable()
export class DeleteDwellingUseCase {
  constructor(
    @Inject(DWELLING_MUTATION_REPOSITORY_PORT)
    private readonly dwellingRepository: DwellingMutationRepositoryPort,
    @Inject(DWELLING_IMAGE_STORAGE_PORT)
    private readonly imageStorage: DwellingImageStoragePort,
  ) {}

  async execute(input: { dwellingId: string; userId: string }): Promise<void> {
    const dwelling = await this.dwellingRepository.findById(input.dwellingId);
    if (!dwelling) {
      throw new DwellingNotFoundError(input.dwellingId);
    }
    const props = dwelling.toPrimitives();
    if (props.user.id !== input.userId) {
      throw new DwellingForbiddenError();
    }

    const imageIds = [
      ...new Set(
        props.details
          .map((detail) => detail.external_id ?? detail.public_id)
          .filter(
            (imageId): imageId is string =>
              typeof imageId === 'string' && imageId.length > 0,
          ),
      ),
    ];
    const cleanup = await Promise.allSettled(
      imageIds.map((imageId) => this.imageStorage.deleteImage(imageId)),
    );
    if (cleanup.some((result) => result.status === 'rejected')) {
      throw new DwellingImageDeletionFailedError();
    }

    const deleted = await this.dwellingRepository.deleteOwned(
      input.dwellingId,
      input.userId,
    );
    if (!deleted) {
      throw new DwellingNotFoundError(input.dwellingId);
    }
  }
}
