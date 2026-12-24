import { describe, expect, it } from 'vitest';
import { AppVersionPolicy } from './app-version-policy.entity.js';
import { InvalidAppVersionPolicyError } from '../errors/app-version-policy.errors.js';

describe('AppVersionPolicy', () => {
  it('accepts a disabled policy without release details', () => {
    const policy = AppVersionPolicy.create({
      platform: 'ANDROID',
      enabled: false,
    });

    expect(policy.toPrimitives()).toMatchObject({
      platform: 'ANDROID',
      enabled: false,
    });
  });

  it('requires complete valid release details when enabled', () => {
    expect(() =>
      AppVersionPolicy.create({
        platform: 'IOS',
        enabled: true,
        latest: { version: '1.2.0', build: 12 },
        minimumSupported: { version: '1.0.0', build: 13 },
        updateUrl: 'https://apps.apple.com/app/id123',
        optionalMessage: 'Actualiza',
        requiredMessage: 'Actualiza para continuar',
      }),
    ).toThrow(InvalidAppVersionPolicyError);
  });
});
