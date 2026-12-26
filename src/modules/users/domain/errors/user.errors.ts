import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class UserNotFoundError extends DomainError {
  constructor() {
    super('USER_NOT_FOUND', 'NOT_FOUND', 'Usuario no encontrado');
  }
}

export class UserAlreadyExistsError extends DomainError {
  constructor() {
    super('USER_ALREADY_EXISTS', 'CONFLICT', 'Correo en uso');
  }
}

export class UserFcmTokenRequiredError extends DomainError {
  constructor() {
    super(
      'USER_FCM_TOKEN_REQUIRED',
      'VALIDATION',
      'El token de notificaciones es obligatorio',
    );
  }
}
