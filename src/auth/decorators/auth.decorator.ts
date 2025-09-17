import { SetMetadata, applyDecorators, UseGuards } from '@nestjs/common';
import { AUTH_CONFIG_KEY, AuthConfig } from '../../core/constants';
import { AuthGuard } from '../guards/auth.guard';

export function Auth(config: AuthConfig = {}) {
  return applyDecorators(
    SetMetadata(AUTH_CONFIG_KEY, config),
    UseGuards(AuthGuard),
  );
}
