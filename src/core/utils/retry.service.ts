import { Injectable } from '@nestjs/common';
import { LoggerService } from './logger.service';

export interface RetryConfig {
  maxAttempts: number;
  initialDelay: number;
  maxDelay: number;
  exponentialBase: number;
  jitterMaxMs: number;
}

export interface RetryMetrics {
  totalAttempts: number;
  successfulAttempts: number;
  failedAttempts: number;
  lastAttemptTime: Date;
  totalRetryTime: number;
}

export interface RetryOptions extends Partial<RetryConfig> {
  retryOn?: (error: any) => boolean;
  onRetry?: (error: any, attempt: number) => void;
}

@Injectable()
export class RetryService {
  constructor(private readonly logger: LoggerService) {}

  /**
   * Ejecutar una función con retry automático
   */
  async execute<T>(
    fn: () => Promise<T>,
    config: RetryConfig,
    options: RetryOptions = {},
  ): Promise<T> {
    const startTime = Date.now();
    let lastError: any;
    let totalAttempts = 0;

    const shouldRetry = options.retryOn || this.defaultRetryCondition;
    const maxAttempts = Math.max(1, config.maxAttempts);

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      totalAttempts++;
      
      try {
        const result = await fn();
        
        if (attempt > 1) {
          this.logger.log(
            `Operación exitosa después de ${attempt} intentos en ${Date.now() - startTime}ms`,
            'RetryService'
          );
        }
        
        return result;
      } catch (error) {
        lastError = error;
        
        // Verificar si debemos reintentar
        if (attempt === maxAttempts || !shouldRetry(error)) {
          this.logger.error(
            `Operación falló después de ${totalAttempts} intentos: ${error.message}`,
            error.stack,
            'RetryService'
          );
          throw error;
        }

        // Callback de retry
        if (options.onRetry) {
          options.onRetry(error, attempt);
        }

        // Calcular delay para el próximo intento
        const delay = this.calculateDelay(attempt, config);
        
        this.logger.warn(
          `Intento ${attempt}/${maxAttempts} falló: ${error.message}. ` +
          `Reintentando en ${delay}ms...`,
          'RetryService'
        );

        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  /**
   * Ejecutar con retry y timeout combinados
   */
  async executeWithTimeout<T>(
    fn: () => Promise<T>,
    config: RetryConfig,
    timeoutMs: number,
    options: RetryOptions = {},
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs);
    });

    return Promise.race([
      this.execute(fn, config, options),
      timeoutPromise,
    ]);
  }

  /**
   * Calcular delay con exponential backoff y jitter
   */
  private calculateDelay(attempt: number, config: RetryConfig): number {
    // Exponential backoff: initialDelay * (base ^ (attempt - 1))
    const exponentialDelay = config.initialDelay * Math.pow(config.exponentialBase, attempt - 1);
    
    // Aplicar límite máximo
    const cappedDelay = Math.min(exponentialDelay, config.maxDelay);
    
    // Agregar jitter aleatorio para evitar thundering herd
    const jitter = Math.random() * config.jitterMaxMs;
    
    return Math.floor(cappedDelay + jitter);
  }

  /**
   * Condición de retry por defecto
   */
  private defaultRetryCondition(error: any): boolean {
    // Retry en errores de red, timeouts, y errores 5xx
    if (error.code === 'ECONNRESET' || 
        error.code === 'ENOTFOUND' || 
        error.code === 'ECONNREFUSED' ||
        error.code === 'ETIMEDOUT') {
      return true;
    }

    // Retry en errores HTTP 5xx y algunos 4xx
    if (error.response) {
      const status = error.response.status;
      return status >= 500 || status === 429 || status === 408;
    }

    // Retry en errores de timeout
    if (error.message && error.message.toLowerCase().includes('timeout')) {
      return true;
    }

    return false;
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Crear configuración optimizada para diferentes tipos de operaciones
   */
  static createConfig(type: 'fast' | 'normal' | 'slow'): RetryConfig {
    switch (type) {
      case 'fast':
        return {
          maxAttempts: 3,
          initialDelay: 100,
          maxDelay: 1000,
          exponentialBase: 2,
          jitterMaxMs: 50,
        };
      
      case 'normal':
        return {
          maxAttempts: 3,
          initialDelay: 500,
          maxDelay: 5000,
          exponentialBase: 2,
          jitterMaxMs: 200,
        };
      
      case 'slow':
        return {
          maxAttempts: 5,
          initialDelay: 1000,
          maxDelay: 30000,
          exponentialBase: 2,
          jitterMaxMs: 1000,
        };
      
      default:
        return RetryService.createConfig('normal');
    }
  }
}