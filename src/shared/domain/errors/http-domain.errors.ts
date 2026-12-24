import { DomainError } from './domain.error.js';

export class UnauthorizedError extends DomainError {
  constructor(message = 'Unauthorized') {
    super('UNAUTHORIZED', 'UNAUTHORIZED', message, 'Unauthorized');
  }
}

export class InvalidTokenError extends DomainError {
  constructor(message = 'Token inválido') {
    super('INVALID_TOKEN', 'UNAUTHORIZED', message, 'Unauthorized');
  }
}

export class MissingTokenError extends DomainError {
  constructor() {
    super('MISSING_TOKEN', 'UNAUTHORIZED', 'No token provided', 'Unauthorized');
  }
}

export class EmailNotVerifiedError extends DomainError {
  constructor() {
    super(
      'EMAIL_NOT_VERIFIED',
      'FORBIDDEN',
      'Debes verificar tu correo electrónico para usar la aplicación',
      'EmailNotVerified',
    );
  }
}

export class InvalidMongoIdError extends DomainError {
  constructor() {
    super('INVALID_MONGO_ID', 'VALIDATION', 'Identificador no válido');
  }
}
