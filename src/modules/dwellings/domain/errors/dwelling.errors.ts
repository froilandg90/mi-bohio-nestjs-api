import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class DwellingImageDeletionFailedError extends DomainError {
  constructor() {
    super(
      'DWELLING_IMAGE_DELETION_FAILED',
      'EXTERNAL_FAILURE',
      'No se pudieron eliminar las imágenes de los anuncios',
    );
  }
}
