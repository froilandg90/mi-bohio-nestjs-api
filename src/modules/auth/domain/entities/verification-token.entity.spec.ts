import { describe, expect, it } from 'vitest';
import { VerificationToken } from './verification-token.entity.js';

describe('VerificationToken', () => {
  it('validates expiry against a supplied clock time', () => {
    const token = VerificationToken.create({
      userId: '66f000000000000000000001',
      token: '004217',
      expiresAt: new Date('2026-12-23T12:15:00.000Z'),
    });

    expect(token.isExpired(new Date('2026-12-23T12:14:59.999Z'))).toBe(false);
    expect(token.isExpired(new Date('2026-12-23T12:15:00.000Z'))).toBe(true);
  });
});
