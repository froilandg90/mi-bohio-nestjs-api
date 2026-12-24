import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class AuthUserNotFoundError extends DomainError {
  constructor() {
    super('AUTH_USER_NOT_FOUND', 'NOT_FOUND', 'Usuario no encontrado');
  }
}

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super(
      'INVALID_CREDENTIALS',
      'UNAUTHORIZED',
      'Credenciales no válidas',
      'Unauthorized',
    );
  }
}

export class EmailAlreadyInUseError extends DomainError {
  constructor() {
    super('EMAIL_ALREADY_IN_USE', 'CONFLICT', 'Correo en uso');
  }
}

export class AuthEmailDeliveryFailedError extends DomainError {
  constructor() {
    super(
      'AUTH_EMAIL_DELIVERY_FAILED',
      'EXTERNAL_FAILURE',
      'No se pudo enviar el correo electrónico',
    );
  }
}
