import { describe, expect, it } from 'vitest';
import { PasswordResetToken } from './password-reset-token.entity.js';

describe('PasswordResetToken', () => {
  const expiresAt = new Date('2026-12-25T13:00:00.000Z');

  it('accepts a 32-byte hexadecimal token and copies the expiration date', () => {
    const token = PasswordResetToken.create({
      userId: '66f000000000000000000001',
      token: 'ab'.repeat(32),
      expiresAt,
    });

    expect(token.token).toBe('ab'.repeat(32));
    expect(token.expiresAt).not.toBe(expiresAt);
    expect(token.isExpired(new Date('2026-12-25T12:00:00.000Z'))).toBe(false);
  });

  it('treats the exact expiration instant as expired', () => {
    const token = PasswordResetToken.create({
      userId: '66f000000000000000000001',
      token: 'cd'.repeat(32),
      expiresAt,
    });

    expect(token.isExpired(expiresAt)).toBe(true);
  });

  it('rejects tokens that are not 64 hexadecimal characters', () => {
    expect(() =>
      PasswordResetToken.create({
        userId: '66f000000000000000000001',
        token: 'not-a-secure-token',
        expiresAt,
      }),
    ).toThrow('El token de recuperación no es válido');
  });
});
