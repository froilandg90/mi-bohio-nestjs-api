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

export class AuthEmailNotFoundError extends DomainError {
  constructor() {
    super('AUTH_EMAIL_NOT_FOUND', 'NOT_FOUND', 'Correo no encontrado');
  }
}

export class PasswordResetCredentialsRequiredError extends DomainError {
  constructor() {
    super(
      'PASSWORD_RESET_CREDENTIALS_REQUIRED',
      'VALIDATION',
      'El usuario y el token son obligatorios para cambiar la contraseña',
    );
  }
}

export class PasswordResetTokenNotFoundError extends DomainError {
  constructor() {
    super(
      'PASSWORD_RESET_TOKEN_NOT_FOUND',
      'NOT_FOUND',
      'Token de recuperación no encontrado',
    );
  }
}

export class PasswordResetTokenExpiredError extends DomainError {
  constructor() {
    super(
      'PASSWORD_RESET_TOKEN_EXPIRED',
      'VALIDATION',
      'El token de recuperación ha expirado',
    );
  }
}

export class CurrentPasswordRequiredError extends DomainError {
  constructor() {
    super(
      'CURRENT_PASSWORD_REQUIRED',
      'VALIDATION',
      'La contraseña actual es obligatoria',
    );
  }
}

export class CurrentPasswordIncorrectError extends DomainError {
  constructor() {
    super(
      'CURRENT_PASSWORD_INCORRECT',
      'UNAUTHORIZED',
      'La contraseña actual no es correcta',
      'Unauthorized',
    );
  }
}

export class NewPasswordTooShortError extends DomainError {
  constructor() {
    super(
      'NEW_PASSWORD_TOO_SHORT',
      'VALIDATION',
      'La contraseña nueva debe tener al menos 8 caracteres',
    );
  }
}

export class VerificationCodeNotFoundError extends DomainError {
  constructor() {
    super(
      'VERIFICATION_CODE_NOT_FOUND',
      'NOT_FOUND',
      'No se encontró un código de verificación para este usuario',
    );
  }
}

export class VerificationCodeExpiredError extends DomainError {
  constructor() {
    super(
      'VERIFICATION_CODE_EXPIRED',
      'VALIDATION',
      'El código de verificación ha expirado',
    );
  }
}

export class VerificationCodeIncorrectError extends DomainError {
  constructor() {
    super(
      'VERIFICATION_CODE_INCORRECT',
      'VALIDATION',
      'El código de verificación es incorrecto',
    );
  }
}
