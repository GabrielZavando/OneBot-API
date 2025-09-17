import { Injectable, Logger, LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Servicio centralizado de logging con diferentes niveles y contextos
 */
@Injectable()
export class LoggerService {
  private readonly logger = new Logger(LoggerService.name);
  private readonly logLevel: LogLevel;
  private readonly isProduction: boolean;

  constructor(private configService: ConfigService) {
    this.logLevel = this.configService.get('LOG_LEVEL', 'log') as LogLevel;
    this.isProduction = this.configService.get('NODE_ENV') === 'production';
  }

  /**
   * Log general
   */
  log(message: string, context?: string, meta?: any) {
    if (this.shouldLog('log')) {
      this.logger.log(this.formatMessage(message, meta), context);
    }
  }

  /**
   * Log de error
   */
  error(message: string, trace?: string, context?: string, meta?: any) {
    if (this.shouldLog('error')) {
      this.logger.error(this.formatMessage(message, meta), trace, context);
    }
  }

  /**
   * Log de warning
   */
  warn(message: string, context?: string, meta?: any) {
    if (this.shouldLog('warn')) {
      this.logger.warn(this.formatMessage(message, meta), context);
    }
  }

  /**
   * Log de debug
   */
  debug(message: string, context?: string, meta?: any) {
    if (this.shouldLog('debug')) {
      this.logger.debug(this.formatMessage(message, meta), context);
    }
  }

  /**
   * Log específico para timing/performance
   */
  timing(operation: string, duration: number, context?: string, meta?: any) {
    const message = `${operation} completed in ${duration}ms`;
    this.log(message, context, { ...meta, duration, operation });
  }

  /**
   * Log específico para RAG operations
   */
  rag(operation: string, data: any, context = 'RAG') {
    this.log(`RAG ${operation}`, context, {
      operation,
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log específico para LLM operations
   */
  llm(operation: string, data: any, context = 'LLM') {
    this.log(`LLM ${operation}`, context, {
      operation,
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log específico para analytics
   */
  analytics(event: string, data: any, context = 'Analytics') {
    this.log(`Analytics: ${event}`, context, {
      event,
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['error', 'warn', 'log', 'debug', 'verbose'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const requestedLevelIndex = levels.indexOf(level);
    
    return requestedLevelIndex <= currentLevelIndex;
  }

  private formatMessage(message: string, meta?: any): string {
    if (!meta || this.isProduction) {
      return message;
    }
    
    try {
      const metaStr = typeof meta === 'object' ? JSON.stringify(meta, null, 2) : String(meta);
      return `${message} | Meta: ${metaStr}`;
    } catch {
      return message;
    }
  }
}