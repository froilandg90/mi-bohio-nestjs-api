import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

export class AccountUserNotFoundError extends DomainError {
  constructor() {
    super('USER_NOT_FOUND', 'NOT_FOUND', 'Usuario no encontrado');
  }
}

export class UserAccountHasCreditsError extends DomainError {
  constructor() {
    super(
      'USER_ACCOUNT_HAS_CREDITS',
      'CONFLICT',
      'Usa tus créditos Mi Bohío antes de eliminar la cuenta',
    );
  }
}
