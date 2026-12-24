import { ConfigService } from '@nestjs/config';
import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { JoseTokenServiceAdapter } from './jose-token-service.adapter.js';

describe('JoseTokenServiceAdapter', () => {
  const secret = 'legacy-secret-shorter-than-32-bytes';
  const service = new JoseTokenServiceAdapter({
    getOrThrow: () => secret,
  } as unknown as ConfigService);

  it('signs and verifies compatible HS256 access tokens using the original secret bytes', async () => {
    const token = await service.sign({
      id: '66f000000000000000000001',
      username: 'Person',
      email: 'person@example.com',
      verified: false,
    });

    await expect(service.verify(token)).resolves.toEqual({
      id: '66f000000000000000000001',
      username: 'Person',
      email: 'person@example.com',
      verified: false,
    });
  });

  it('treats a legacy JWT without the verified claim as verified', async () => {
    const token = await new SignJWT({
      username: 'Person',
      email: 'person@example.com',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('66f000000000000000000001')
      .setIssuedAt()
      .setExpirationTime('1d')
      .sign(new TextEncoder().encode(secret));

    await expect(service.verify(token)).resolves.toMatchObject({
      verified: true,
    });
  });
});
