import { DomainError } from '../../../../shared/domain/errors/domain.error.js';

class InvalidVerificationCodeError extends DomainError {
  constructor() {
    super(
      'INVALID_VERIFICATION_CODE',
      'VALIDATION',
      'El código de verificación debe tener 6 dígitos',
    );
  }
}

export class VerificationToken {
  private constructor(
    public readonly userId: string,
    public readonly token: string,
    public readonly expiresAt: Date,
  ) {}

  static create(input: {
    userId: string;
    token: string;
    expiresAt: Date;
  }): VerificationToken {
    if (!/^\d{6}$/.test(input.token)) {
      throw new InvalidVerificationCodeError();
    }

    return new VerificationToken(
      input.userId,
      input.token,
      new Date(input.expiresAt),
    );
  }

  isExpired(referenceDate = new Date()): boolean {
    return this.expiresAt.getTime() <= referenceDate.getTime();
  }
}
