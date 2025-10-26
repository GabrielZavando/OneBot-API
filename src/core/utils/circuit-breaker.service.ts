import { Injectable } from '@nestjs/common';
import { LoggerService } from './logger.service';

export enum CircuitBreakerState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface CircuitBreakerMetrics {
  state: CircuitBreakerState;
  failures: number;
  successes: number;
  requests: number;
  lastFailureTime?: Date;
  lastSuccessTime?: Date;
  nextAttemptTime?: Date;
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  recoveryTimeout: number;
  monitoringPeriod: number;
  minimumThroughput: number;
}

@Injectable()
export class CircuitBreakerService {
  private breakers = new Map<string, CircuitBreakerInstance>();

  constructor(private readonly logger: LoggerService) {}

  /**
   * Crear o obtener un circuit breaker
   */
  getCircuitBreaker(name: string, config: CircuitBreakerConfig): CircuitBreakerInstance {
    if (!this.breakers.has(name)) {
      this.breakers.set(name, new CircuitBreakerInstance(name, config, this.logger));
    }
    return this.breakers.get(name)!;
  }

  /**
   * Obtener métricas de todos los circuit breakers
   */
  getAllMetrics(): Record<string, CircuitBreakerMetrics> {
    const metrics: Record<string, CircuitBreakerMetrics> = {};
    for (const [name, breaker] of this.breakers) {
      metrics[name] = breaker.getMetrics();
    }
    return metrics;
  }

  /**
   * Resetear un circuit breaker específico
   */
  reset(name: string): void {
    const breaker = this.breakers.get(name);
    if (breaker) {
      breaker.reset();
      this.logger.log(`Circuit breaker '${name}' reseteado manualmente`, 'CircuitBreakerService');
    }
  }

  /**
   * Resetear todos los circuit breakers
   */
  resetAll(): void {
    for (const [name, breaker] of this.breakers) {
      breaker.reset();
    }
    this.logger.log('Todos los circuit breakers reseteados', 'CircuitBreakerService');
  }
}

export class CircuitBreakerInstance {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED;
  private failures = 0;
  private successes = 0;
  private requests = 0;
  private lastFailureTime?: Date;
  private lastSuccessTime?: Date;
  private nextAttemptTime?: Date;
  private windowStart = Date.now();

  constructor(
    private readonly name: string,
    private readonly config: CircuitBreakerConfig,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Ejecutar una función con circuit breaker
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (!this.canExecute()) {
      throw new Error(`Circuit breaker '${this.name}' is OPEN. Next attempt at: ${this.nextAttemptTime?.toISOString()}`);
    }

    this.requests++;
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  /**
   * Verificar si se puede ejecutar la operación
   */
  private canExecute(): boolean {
    this.resetCountersIfNeeded();

    switch (this.state) {
      case CircuitBreakerState.CLOSED:
        return true;
      
      case CircuitBreakerState.OPEN:
        if (this.nextAttemptTime && Date.now() >= this.nextAttemptTime.getTime()) {
          this.state = CircuitBreakerState.HALF_OPEN;
          this.logger.log(`Circuit breaker '${this.name}' cambió a HALF_OPEN`, 'CircuitBreakerService');
          return true;
        }
        return false;
      
      case CircuitBreakerState.HALF_OPEN:
        return true;
      
      default:
        return false;
    }
  }

  /**
   * Manejar éxito de operación
   */
  private onSuccess(): void {
    this.successes++;
    this.lastSuccessTime = new Date();

    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.state = CircuitBreakerState.CLOSED;
      this.failures = 0;
      this.logger.log(`Circuit breaker '${this.name}' cambió a CLOSED después de éxito`, 'CircuitBreakerService');
    }
  }

  /**
   * Manejar fallo de operación
   */
  private onFailure(): void {
    this.failures++;
    this.lastFailureTime = new Date();

    const failureRate = this.requests >= this.config.minimumThroughput 
      ? this.failures / this.requests 
      : 0;

    if (this.state === CircuitBreakerState.CLOSED || this.state === CircuitBreakerState.HALF_OPEN) {
      if (this.failures >= this.config.failureThreshold && failureRate > 0.5) {
        this.state = CircuitBreakerState.OPEN;
        this.nextAttemptTime = new Date(Date.now() + this.config.recoveryTimeout);
        
        this.logger.warn(
          `Circuit breaker '${this.name}' cambió a OPEN. ` +
          `Fallos: ${this.failures}/${this.requests} (${(failureRate * 100).toFixed(1)}%). ` +
          `Próximo intento: ${this.nextAttemptTime.toISOString()}`, 
          'CircuitBreakerService'
        );
      }
    }
  }

  /**
   * Resetear contadores si ha pasado el período de monitoreo
   */
  private resetCountersIfNeeded(): void {
    const now = Date.now();
    if (now - this.windowStart >= this.config.monitoringPeriod) {
      this.failures = 0;
      this.successes = 0;
      this.requests = 0;
      this.windowStart = now;
    }
  }

  /**
   * Obtener métricas actuales
   */
  getMetrics(): CircuitBreakerMetrics {
    this.resetCountersIfNeeded();
    
    return {
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      requests: this.requests,
      lastFailureTime: this.lastFailureTime,
      lastSuccessTime: this.lastSuccessTime,
      nextAttemptTime: this.nextAttemptTime,
    };
  }

  /**
   * Resetear circuit breaker manualmente
   */
  reset(): void {
    this.state = CircuitBreakerState.CLOSED;
    this.failures = 0;
    this.successes = 0;
    this.requests = 0;
    this.lastFailureTime = undefined;
    this.lastSuccessTime = undefined;
    this.nextAttemptTime = undefined;
    this.windowStart = Date.now();
  }
}