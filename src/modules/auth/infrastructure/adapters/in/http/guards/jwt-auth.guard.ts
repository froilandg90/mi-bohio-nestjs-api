import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TOKEN_SERVICE_PORT } from '../../../../../application/ports/out/token-service.port.js';
import type { TokenServicePort } from '../../../../../application/ports/out/token-service.port.js';
import type { AuthenticatedUser } from '../../../../../domain/value-objects/authenticated-user.vo.js';
import {
  EmailNotVerifiedError,
  InvalidTokenError,
  MissingTokenError,
  UnauthorizedError,
} from '../../../../../../../shared/domain/errors/http-domain.errors.js';
import { ALLOW_UNVERIFIED_ROUTE } from '../../../../../../../shared/infrastructure/http/decorators/allow-unverified.decorator.js';
import { OPTIONAL_AUTH_ROUTE } from '../../../../../../../shared/infrastructure/http/decorators/optional-auth.decorator.js';
import { IS_PUBLIC_ROUTE } from '../../../../../../../shared/infrastructure/http/decorators/public.decorator.js';

interface AuthenticatedRequest {
  headers: { authorization?: string };
  user?: AuthenticatedUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const handler = context.getHandler();
    const controller = context.getClass();
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE, [
      handler,
      controller,
    ]);
    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const isOptionalAuth = this.reflector.getAllAndOverride<boolean>(
      OPTIONAL_AUTH_ROUTE,
      [handler, controller],
    );
    if (isOptionalAuth) {
      request.user = undefined;
      const token = authorization?.startsWith('Bearer ')
        ? authorization.slice('Bearer '.length)
        : undefined;
      if (!token) {
        return true;
      }

      try {
        request.user = await this.tokenService.verify(token);
      } catch {
        // The legacy optional-auth contract treats invalid bearer tokens as anonymous.
      }
      return true;
    }

    if (!authorization?.startsWith('Bearer ')) {
      throw new InvalidTokenError();
    }

    const token = authorization.slice('Bearer '.length);
    if (!token) {
      throw new MissingTokenError();
    }

    let user: AuthenticatedUser;
    try {
      user = await this.tokenService.verify(token);
    } catch {
      throw new UnauthorizedError();
    }

    request.user = user;
    const allowUnverified = this.reflector.getAllAndOverride<boolean>(
      ALLOW_UNVERIFIED_ROUTE,
      [handler, controller],
    );
    if (!allowUnverified && user.verified === false) {
      throw new EmailNotVerifiedError();
    }

    return true;
  }
}
