import { SetMetadata } from '@nestjs/common';

export const ALLOW_UNVERIFIED_ROUTE = Symbol('ALLOW_UNVERIFIED_ROUTE');

export const AllowUnverified = () =>
  SetMetadata(ALLOW_UNVERIFIED_ROUTE, true);
