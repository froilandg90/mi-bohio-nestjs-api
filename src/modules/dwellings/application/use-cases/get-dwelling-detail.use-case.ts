import { Inject, Injectable } from '@nestjs/common';
import { DwellingNotFoundError, DwellingNotVisibleError } from '../../domain/errors/dwelling.errors.js';
import { DWELLING_DETAIL_REPOSITORY_PORT } from '../ports/out/dwelling-detail.port.js';
import type { DwellingDetailRepositoryPort } from '../ports/out/dwelling-detail.port.js';

export interface GetDwellingDetailInput {
  dwellingId: string;
  user?: { id: string; email: string };
  referenceDate?: Date;
}

@Injectable()
export class GetDwellingDetailUseCase {
  constructor(
    @Inject(DWELLING_DETAIL_REPOSITORY_PORT)
    private readonly repository: DwellingDetailRepositoryPort,
  ) {}

  async execute(input: GetDwellingDetailInput) {
    const dwelling = await this.repository.findById(input.dwellingId);
    if (!dwelling) {
      throw new DwellingNotFoundError(input.dwellingId);
    }

    const owner = dwelling.isOwnedBy(input.user?.email ?? '');
    if (!dwelling.isPublished(input.referenceDate) && !owner) {
      throw new DwellingNotVisibleError(Boolean(input.user));
    }

    const result = dwelling.toPrimitives();
    if (input.user) {
      if (!/^[\da-f]{24}$/i.test(input.user.id)) {
        throw new DwellingNotFoundError(input.dwellingId);
      }
      result.viewsCount = await this.repository.recordViewOnce(
        input.dwellingId,
        input.user.id,
      );
    }
    return result;
  }
}
