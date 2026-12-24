import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { jwtVerify, SignJWT } from 'jose';
import type { AuthenticatedUser } from '../../../../domain/value-objects/authenticated-user.vo.js';
import type { TokenServicePort } from '../../../../application/ports/out/token-service.port.js';

@Injectable()
export class JoseTokenServiceAdapter implements TokenServicePort {
  private readonly secret: Uint8Array;

  constructor(configService: ConfigService) {
    this.secret = new TextEncoder().encode(
      configService.getOrThrow<string>('JWT_SECRET'),
    );
  }

  sign(user: AuthenticatedUser): Promise<string> {
    return new SignJWT({
      username: user.username,
      email: user.email,
      verified: user.verified,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime('1d')
      .sign(this.secret);
  }

  async verify(token: string): Promise<AuthenticatedUser> {
    const { payload } = await jwtVerify(token, this.secret, {
      algorithms: ['HS256'],
    });
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string'
    ) {
      throw new Error('Invalid JWT claims');
    }

    return {
      id: payload.sub,
      email: payload.email,
      username:
        typeof payload.username === 'string' ? payload.username : '',
      // Existing mobile sessions without `verified` remain verified.
      verified: payload.verified !== false,
    };
  }
}
