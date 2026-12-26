import { Inject, Injectable } from '@nestjs/common';
import { DWELLING_LIKE_REPOSITORY_PORT } from '../ports/out/dwelling-interaction.port.js';
import type { DwellingLikeRepositoryPort } from '../ports/out/dwelling-interaction.port.js';
import { InvalidDwellingDataError } from '../../domain/errors/dwelling.errors.js';

@Injectable()
export class GetDwellingLikeUseCase {
  constructor(
    @Inject(DWELLING_LIKE_REPOSITORY_PORT)
    private readonly repository: DwellingLikeRepositoryPort,
  ) {}

  execute(dwellingId: string, userId: string) {
    validateUserId(userId);
    return this.repository.getLikeState(dwellingId, userId);
  }
}

function validateUserId(userId: string): void {
  if (!/^[\da-f]{24}$/i.test(userId)) {
    throw new InvalidDwellingDataError('El identificador del usuario no es válido');
  }
}
