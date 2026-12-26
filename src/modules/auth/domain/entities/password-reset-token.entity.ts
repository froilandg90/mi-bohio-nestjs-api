import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

class InvalidPasswordResetTokenError extends DomainError {
  constructor() {
    super(
      'INVALID_PASSWORD_RESET_TOKEN',
      'VALIDATION',
      'El token de recuperación no es válido',
    );
  }
}

export class PasswordResetToken {
  private constructor(
    public readonly userId: string,
    public readonly token: string,
    public readonly expiresAt: Date,
  ) {}

  static create(input: {
    userId: string;
    token: string;
    expiresAt: Date;
  }): PasswordResetToken {
    if (!/^[\da-f]{64}$/i.test(input.token)) {
      throw new InvalidPasswordResetTokenError();
    }

    const expiresAt = new Date(input.expiresAt);
    if (Number.isNaN(expiresAt.getTime())) {
      throw new InvalidPasswordResetTokenError();
    }

    return new PasswordResetToken(input.userId, input.token, expiresAt);
  }

  isExpired(referenceDate = new Date()): boolean {
    return this.expiresAt.getTime() <= referenceDate.getTime();
  }
}
