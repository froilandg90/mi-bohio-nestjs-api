import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class DwellingNotFoundError extends DomainError {
  constructor(id: string) {
    super('DWELLING_NOT_FOUND', 'NOT_FOUND', `La vivienda con id ${id} no existe`);
  }
}

export class DwellingForbiddenError extends DomainError {
  constructor() {
    super(
      'DWELLING_FORBIDDEN',
      'FORBIDDEN',
      'No tienes permiso para modificar este anuncio',
    );
  }
}

export class DwellingNotVisibleError extends DomainError {
  constructor(forbidden: boolean) {
    super(
      forbidden ? 'DWELLING_FORBIDDEN' : 'DWELLING_NOT_FOUND',
      forbidden ? 'FORBIDDEN' : 'NOT_FOUND',
      forbidden
        ? 'No tienes permiso para ver este anuncio'
        : 'El anuncio solicitado no existe',
    );
  }
}

export class InvalidDwellingDataError extends DomainError {
  constructor(message: string) {
    super('DWELLING_INVALID_DATA', 'VALIDATION', message);
  }
}

export class DwellingOwnerNotFoundError extends DomainError {
  constructor() {
    super('DWELLING_OWNER_NOT_FOUND', 'NOT_FOUND', 'No se encontró el usuario');
  }
}

export class DwellingImageUploadFailedError extends DomainError {
  constructor() {
    super(
      'DWELLING_IMAGE_UPLOAD_FAILED',
      'EXTERNAL_FAILURE',
      'No se pudieron cargar las imágenes del anuncio',
    );
  }
}

export class DwellingImageDeletionFailedError extends DomainError {
  constructor() {
    super(
      'DWELLING_IMAGE_DELETION_FAILED',
      'EXTERNAL_FAILURE',
      'No se pudieron eliminar las imágenes de los anuncios',
    );
  }
}

export class DwellingInteractionConflictError extends DomainError {
  constructor() {
    super(
      'DWELLING_INTERACTION_CONFLICT',
      'CONFLICT',
      'No se pudo actualizar la interacción del anuncio',
    );
  }
}
