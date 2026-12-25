import { InvalidPublicationAllowanceError } from '../errors/catalog.errors.js';

export function resolvePublicationAllowance(
  plan: string,
  storedIncluded: unknown,
): number | null {
  if (storedIncluded === undefined) {
    return plan === 'ADMIN' ? null : plan === 'FREE' ? 1 : 4;
  }
  if (storedIncluded === null) {
    return null;
  }
  if (Number.isInteger(storedIncluded) && Number(storedIncluded) >= 1) {
    return Number(storedIncluded);
  }
  throw new InvalidPublicationAllowanceError(plan);
}
