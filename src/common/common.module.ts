import { Global, Module } from '@nestjs/common';
// Módulo común: punto de extensión para utilidades compartidas
export * from './constants';
export * from './filters/http-exception.filter';
export * from './interceptors/logging.interceptor';

@Global()
@Module({
  providers: [],
  exports: [],
})
export class CommonModule {}
