export type DomainErrorKind =
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'EXTERNAL_FAILURE'
  | 'INVARIANT';

export abstract class DomainError extends Error {
  protected constructor(
    public readonly code: string,
    public readonly kind: DomainErrorKind,
    message: string | string[],
    public readonly errorName?: string,
  ) {
    super(Array.isArray(message) ? message.join(', ') : message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
