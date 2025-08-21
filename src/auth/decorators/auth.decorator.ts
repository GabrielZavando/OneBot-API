import { SetMetadata, applyDecorators, UseGuards } from '@nestjs/common';
import { AUTH_CONFIG_KEY, AuthConfig } from '../../common/constants';
import { AuthGuard } from '../guards/auth.guard';
import { FirebaseAuthGuard } from '../guards/firebase-auth.guard';

export function Auth(config: AuthConfig = {}) {
  return applyDecorators(
    SetMetadata(AUTH_CONFIG_KEY, config),
    UseGuards(FirebaseAuthGuard, AuthGuard),
  );
}
