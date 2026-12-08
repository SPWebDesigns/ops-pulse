import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Role } from '../database/schema.js';

export const IS_PUBLIC = 'isPublic';
export const ROLES = 'roles';

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  role: Role;
}

/** Opt a route out of the global JWT guard. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Restrict a route to the given roles. `admin` always passes. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
