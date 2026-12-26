import { SetMetadata } from '@nestjs/common';

export const OPTIONAL_AUTH_ROUTE = Symbol('OPTIONAL_AUTH_ROUTE');

export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH_ROUTE, true);
