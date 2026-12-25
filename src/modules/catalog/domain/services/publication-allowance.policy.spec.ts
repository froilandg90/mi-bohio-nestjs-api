import { describe, expect, it } from 'vitest';
import { InvalidPublicationAllowanceError } from '../errors/catalog.errors.js';
import { resolvePublicationAllowance } from './publication-allowance.policy.js';

describe('resolvePublicationAllowance', () => {
  it.each([
    ['FREE', undefined, 1],
    ['PAID', undefined, 4],
    ['ADMIN', undefined, null],
    ['FREE', null, null],
    ['PAID', 7, 7],
  ])('resolves %s with stored allowance %s', (plan, stored, expected) => {
    expect(resolvePublicationAllowance(plan, stored)).toBe(expected);
  });

  it.each([0, -1, 1.5, '4', false])(
    'rejects invalid stored allowance %s',
    (storedIncluded) => {
      expect(() =>
        resolvePublicationAllowance('PAID', storedIncluded),
      ).toThrow(InvalidPublicationAllowanceError);
    },
  );
});
