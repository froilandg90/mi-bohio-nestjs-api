import { Inject, Injectable } from '@nestjs/common';
import { InvalidDwellingDataError } from '../../domain/errors/dwelling.errors.js';
import { DWELLING_LIKE_REPOSITORY_PORT } from '../ports/out/dwelling-interaction.port.js';
import type { DwellingLikeRepositoryPort } from '../ports/out/dwelling-interaction.port.js';

@Injectable()
export class ToggleDwellingLikeUseCase {
  constructor(
    @Inject(DWELLING_LIKE_REPOSITORY_PORT)
    private readonly repository: DwellingLikeRepositoryPort,
  ) {}

  execute(dwellingId: string, userId: string) {
    if (!/^[\da-f]{24}$/i.test(userId)) {
      throw new InvalidDwellingDataError('El identificador del usuario no es válido');
    }
    return this.repository.toggleLike(dwellingId, userId);
  }
}
