import { registerAs } from '@nestjs/config';

export interface RetryConfig {
  maxAttempts: number;
  initialDelay: number;
  maxDelay: number;
  exponentialBase: number;
  jitterMaxMs: number;
}

export interface TimeoutConfig {
  request: number;
  connect: number;
  total: number;
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  recoveryTimeout: number;
  monitoringPeriod: number;
  minimumThroughput: number;
}

export interface ResilienceConfig {
  llm: {
    timeout: TimeoutConfig;
    retry: RetryConfig;
    circuitBreaker: CircuitBreakerConfig;
  };
  vectorstore: {
    timeout: TimeoutConfig;
    retry: RetryConfig;
    circuitBreaker: CircuitBreakerConfig;
  };
  global: {
    enableRetries: boolean;
    enableCircuitBreaker: boolean;
    logFailures: boolean;
  };
}

export default registerAs('resilience', (): ResilienceConfig => ({
  llm: {
    timeout: {
      request: parseInt(process.env.LLM_REQUEST_TIMEOUT || '30000'), // 30s
      connect: parseInt(process.env.LLM_CONNECT_TIMEOUT || '5000'),  // 5s
      total: parseInt(process.env.LLM_TOTAL_TIMEOUT || '60000'),     // 1min
    },
    retry: {
      maxAttempts: parseInt(process.env.LLM_MAX_RETRIES || '3'),
      initialDelay: parseInt(process.env.LLM_INITIAL_DELAY || '1000'), // 1s
      maxDelay: parseInt(process.env.LLM_MAX_DELAY || '10000'),        // 10s
      exponentialBase: parseFloat(process.env.LLM_BACKOFF_BASE || '2'),
      jitterMaxMs: parseInt(process.env.LLM_JITTER_MS || '500'),       // 500ms
    },
    circuitBreaker: {
      failureThreshold: parseInt(process.env.LLM_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.LLM_RECOVERY_TIMEOUT || '30000'), // 30s
      monitoringPeriod: parseInt(process.env.LLM_MONITORING_PERIOD || '60000'), // 1min
      minimumThroughput: parseInt(process.env.LLM_MIN_THROUGHPUT || '10'),
    },
  },
  vectorstore: {
    timeout: {
      request: parseInt(process.env.QDRANT_REQUEST_TIMEOUT || '15000'), // 15s
      connect: parseInt(process.env.QDRANT_CONNECT_TIMEOUT || '3000'),  // 3s
      total: parseInt(process.env.QDRANT_TOTAL_TIMEOUT || '30000'),     // 30s
    },
    retry: {
      maxAttempts: parseInt(process.env.QDRANT_MAX_RETRIES || '3'),
      initialDelay: parseInt(process.env.QDRANT_INITIAL_DELAY || '500'), // 500ms
      maxDelay: parseInt(process.env.QDRANT_MAX_DELAY || '5000'),        // 5s
      exponentialBase: parseFloat(process.env.QDRANT_BACKOFF_BASE || '2'),
      jitterMaxMs: parseInt(process.env.QDRANT_JITTER_MS || '200'),      // 200ms
    },
    circuitBreaker: {
      failureThreshold: parseInt(process.env.QDRANT_FAILURE_THRESHOLD || '3'),
      recoveryTimeout: parseInt(process.env.QDRANT_RECOVERY_TIMEOUT || '15000'), // 15s
      monitoringPeriod: parseInt(process.env.QDRANT_MONITORING_PERIOD || '30000'), // 30s
      minimumThroughput: parseInt(process.env.QDRANT_MIN_THROUGHPUT || '5'),
    },
  },
  global: {
    enableRetries: process.env.ENABLE_RETRIES !== 'false',
    enableCircuitBreaker: process.env.ENABLE_CIRCUIT_BREAKER !== 'false',
    logFailures: process.env.LOG_FAILURES !== 'false',
  },
}));