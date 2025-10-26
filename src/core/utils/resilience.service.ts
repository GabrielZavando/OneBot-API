import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from './logger.service';
import { RetryService, RetryConfig, RetryOptions } from './retry.service';
import { CircuitBreakerService, CircuitBreakerConfig, CircuitBreakerInstance } from './circuit-breaker.service';
import { ResilienceConfig } from '../config/resilience.config';

export interface ResilienceOptions extends RetryOptions {
  useCircuitBreaker?: boolean;
  timeoutMs?: number;
  serviceName?: string;
}

export interface ResilienceMetrics {
  circuitBreaker: any;
  retries: {
    totalOperations: number;
    successfulOperations: number;
    failedOperations: number;
    totalRetries: number;
    averageRetryCount: number;
  };
}

@Injectable()
export class ResilienceService implements OnModuleInit {
  private config: ResilienceConfig;
  private operationMetrics = new Map<string, {
    total: number;
    successful: number;
    failed: number;
    retries: number;
  }>();

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
    private readonly retryService: RetryService,
    private readonly circuitBreakerService: CircuitBreakerService,
  ) {}

  onModuleInit() {
    this.config = this.configService.get<ResilienceConfig>('resilience')!;
    this.logger.log('ResilienceService inicializado con configuración centralizada', 'ResilienceService');
  }

  /**
   * Ejecutar operación LLM con resiliencia completa
   */
  async executeLlmOperation<T>(
    operation: () => Promise<T>,
    options: ResilienceOptions = {},
  ): Promise<T> {
    return this.executeWithResilience(
      operation,
      'llm',
      this.config.llm.retry,
      this.config.llm.circuitBreaker,
      this.config.llm.timeout.total,
      options,
    );
  }

  /**
   * Ejecutar operación Vectorstore con resiliencia completa
   */
  async executeVectorstoreOperation<T>(
    operation: () => Promise<T>,
    options: ResilienceOptions = {},
  ): Promise<T> {
    return this.executeWithResilience(
      operation,
      'vectorstore',
      this.config.vectorstore.retry,
      this.config.vectorstore.circuitBreaker,
      this.config.vectorstore.timeout.total,
      options,
    );
  }

  /**
   * Ejecutar operación con resiliencia completa (retry + circuit breaker + timeout)
   */
  private async executeWithResilience<T>(
    operation: () => Promise<T>,
    serviceType: string,
    retryConfig: RetryConfig,
    circuitBreakerConfig: CircuitBreakerConfig,
    defaultTimeoutMs: number,
    options: ResilienceOptions,
  ): Promise<T> {
    const serviceName = options.serviceName || serviceType;
    const useCircuitBreaker = options.useCircuitBreaker ?? this.config.global.enableCircuitBreaker;
    const useRetries = this.config.global.enableRetries;
    const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;

    // Inicializar métricas
    if (!this.operationMetrics.has(serviceName)) {
      this.operationMetrics.set(serviceName, {
        total: 0,
        successful: 0,
        failed: 0,
        retries: 0,
      });
    }

    const metrics = this.operationMetrics.get(serviceName)!;
    metrics.total++;

    const startTime = Date.now();

    try {
      let result: T;

      if (useCircuitBreaker) {
        // Usar circuit breaker
        const circuitBreaker = this.circuitBreakerService.getCircuitBreaker(serviceName, circuitBreakerConfig);
        
        if (useRetries) {
          // Circuit breaker + Retry + Timeout
          result = await circuitBreaker.execute(async () => {
            return this.retryService.executeWithTimeout(
              operation,
              retryConfig,
              timeoutMs,
              {
                ...options,
                onRetry: (error, attempt) => {
                  metrics.retries++;
                  if (options.onRetry) {
                    options.onRetry(error, attempt);
                  }
                  if (this.config.global.logFailures) {
                    this.logger.warn(
                      `${serviceName} reintento ${attempt}: ${error.message}`,
                      'ResilienceService'
                    );
                  }
                },
              }
            );
          });
        } else {
          // Solo Circuit breaker + Timeout
          result = await circuitBreaker.execute(async () => {
            return this.executeWithTimeout(operation, timeoutMs);
          });
        }
      } else if (useRetries) {
        // Solo Retry + Timeout
        result = await this.retryService.executeWithTimeout(
          operation,
          retryConfig,
          timeoutMs,
          {
            ...options,
            onRetry: (error, attempt) => {
              metrics.retries++;
              if (options.onRetry) {
                options.onRetry(error, attempt);
              }
            },
          }
        );
      } else {
        // Solo Timeout
        result = await this.executeWithTimeout(operation, timeoutMs);
      }

      metrics.successful++;
      const duration = Date.now() - startTime;
      
      if (duration > timeoutMs * 0.8) {
        this.logger.warn(
          `${serviceName} operación lenta: ${duration}ms (timeout: ${timeoutMs}ms)`,
          'ResilienceService'
        );
      }

      return result;

    } catch (error) {
      metrics.failed++;
      const duration = Date.now() - startTime;

      if (this.config.global.logFailures) {
        this.logger.error(
          `${serviceName} operación falló después de ${duration}ms: ${error.message}`,
          error.stack,
          'ResilienceService'
        );
      }

      throw error;
    }
  }

  /**
   * Ejecutar operación con timeout simple
   */
  private async executeWithTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number,
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Operation timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    return Promise.race([operation(), timeoutPromise]);
  }

  /**
   * Obtener métricas de resiliencia de un servicio
   */
  getServiceMetrics(serviceName: string): ResilienceMetrics | null {
    const metrics = this.operationMetrics.get(serviceName);
    if (!metrics) return null;

    const circuitBreakerMetrics = this.circuitBreakerService.getAllMetrics()[serviceName];

    return {
      circuitBreaker: circuitBreakerMetrics || null,
      retries: {
        totalOperations: metrics.total,
        successfulOperations: metrics.successful,
        failedOperations: metrics.failed,
        totalRetries: metrics.retries,
        averageRetryCount: metrics.total > 0 ? metrics.retries / metrics.total : 0,
      },
    };
  }

  /**
   * Obtener métricas de todos los servicios
   */
  getAllMetrics(): Record<string, ResilienceMetrics> {
    const result: Record<string, ResilienceMetrics> = {};
    
    for (const serviceName of this.operationMetrics.keys()) {
      const serviceMetrics = this.getServiceMetrics(serviceName);
      if (serviceMetrics) {
        result[serviceName] = serviceMetrics;
      }
    }

    return result;
  }

  /**
   * Resetear métricas de un servicio
   */
  resetServiceMetrics(serviceName: string): void {
    this.operationMetrics.delete(serviceName);
    this.circuitBreakerService.reset(serviceName);
    this.logger.log(`Métricas de ${serviceName} reseteadas`, 'ResilienceService');
  }

  /**
   * Resetear todas las métricas
   */
  resetAllMetrics(): void {
    this.operationMetrics.clear();
    this.circuitBreakerService.resetAll();
    this.logger.log('Todas las métricas de resiliencia reseteadas', 'ResilienceService');
  }

  /**
   * Verificar salud de los servicios
   */
  getHealthStatus(): Record<string, 'healthy' | 'degraded' | 'unhealthy'> {
    const status: Record<string, 'healthy' | 'degraded' | 'unhealthy'> = {};
    const allMetrics = this.circuitBreakerService.getAllMetrics();

    for (const [serviceName, circuitMetrics] of Object.entries(allMetrics)) {
      const operationMetrics = this.operationMetrics.get(serviceName);
      
      if (circuitMetrics.state === 'OPEN') {
        status[serviceName] = 'unhealthy';
      } else if (circuitMetrics.state === 'HALF_OPEN') {
        status[serviceName] = 'degraded';
      } else if (operationMetrics) {
        const failureRate = operationMetrics.total > 0 
          ? operationMetrics.failed / operationMetrics.total 
          : 0;
        
        if (failureRate > 0.5) {
          status[serviceName] = 'unhealthy';
        } else if (failureRate > 0.2) {
          status[serviceName] = 'degraded';
        } else {
          status[serviceName] = 'healthy';
        }
      } else {
        status[serviceName] = 'healthy';
      }
    }

    return status;
  }
}