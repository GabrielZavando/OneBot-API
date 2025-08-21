import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { Role } from '../constants';
import { FirebaseAuthGuard } from '../../auth/guards/firebase-auth.guard';
import { AuthGuard } from '../../auth/guards/auth.guard';

export const ROLES_KEY = 'auth:roles';

export function Roles(...roles: Role[]) {
  return applyDecorators(
    SetMetadata(ROLES_KEY, roles),
    UseGuards(FirebaseAuthGuard, AuthGuard),
  );
}
