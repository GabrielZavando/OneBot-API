import { SetMetadata } from '@nestjs/common';

export const PUBLIC_KEY = 'auth:public';

export function Public() {
  return SetMetadata(PUBLIC_KEY, true);
}
