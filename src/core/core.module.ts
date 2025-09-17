import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CoreService } from './core.service';
import { LoggerService } from './utils/logger.service';
import { TokenCounterService } from './utils/token-counter.service';

/**
 * Core module - Módulo transversal con utilidades, config y servicios comunes
 */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
  ],
  providers: [CoreService, LoggerService, TokenCounterService],
  exports: [CoreService, LoggerService, TokenCounterService],
})
export class CoreModule {}