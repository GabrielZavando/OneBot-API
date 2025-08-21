import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { AUTH_CONFIG_KEY } from '../constants';
import { FirebaseAuthGuard } from '../../auth/guards/firebase-auth.guard';
import { AuthGuard } from '../../auth/guards/auth.guard';

export function Owner(paramName: string) {
  return applyDecorators(
  // Settea metadata de AuthConfig con ownership; el AuthGuard leerá esta config
  SetMetadata(AUTH_CONFIG_KEY, { ownership: paramName }),
    UseGuards(FirebaseAuthGuard, AuthGuard),
  );
}
