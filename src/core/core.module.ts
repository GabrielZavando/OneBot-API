import { Module, Global, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CoreService } from './core.service';
import { LoggerService } from './utils/logger.service';
import { PiiRedactionService } from './utils/pii-redaction.service';
import { TokenCounterService } from './utils/token-counter.service';
import { RetryService } from './utils/retry.service';
import { CircuitBreakerService } from './utils/circuit-breaker.service';
import { ResilienceService } from './utils/resilience.service';
import { TransactionService } from './services/transaction.service';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { MetricsController } from './controllers/metrics.controller';
import resilienceConfig from './config/resilience.config';
import { FirebaseModule } from '../firebase/firebase.module';
import { AuthModule } from '../auth/auth.module';

/**
 * Core module - Módulo transversal con utilidades, config y servicios comunes
 */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [resilienceConfig],
    }),
    FirebaseModule, // Necesario para TransactionService
    forwardRef(() => AuthModule), // Necesario para AuthGuard en MetricsController
  ],
  controllers: [MetricsController],
  providers: [
    CoreService, 
    LoggerService, 
    PiiRedactionService,
    TokenCounterService,
    RetryService,
    CircuitBreakerService,
    ResilienceService,
    TransactionService, // Nuevo servicio transaccional
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
  exports: [
    CoreService, 
    LoggerService, 
    PiiRedactionService,
    TokenCounterService,
    RetryService,
    CircuitBreakerService,
    ResilienceService,
    TransactionService, // Exportar para otros módulos
  ],
})
export class CoreModule {}