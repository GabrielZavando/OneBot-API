import { Injectable, Logger, LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  StructuredLogEntry, 
  ChatLogEntry, 
  LogContext, 
  PerformanceMetrics,
  RagLogData,
  LlmLogData
} from '../interfaces/logging.interface';
import { PiiRedactionService } from './pii-redaction.service';

@Injectable()
export class LoggerService {
  private readonly logger = new Logger(LoggerService.name);
  private readonly logLevel: LogLevel;
  private readonly isProduction: boolean;
  private readonly enableStructuredLogs: boolean;

  constructor(
    private configService: ConfigService,
    private piiRedactionService: PiiRedactionService
  ) {
    this.logLevel = this.configService.get('LOG_LEVEL', 'log') as LogLevel;
    this.isProduction = this.configService.get('NODE_ENV') === 'production';
    this.enableStructuredLogs = this.configService.get('ENABLE_STRUCTURED_LOGS', true);
  }

  structured(entry: StructuredLogEntry) {
    const mappedLevel = this.mapLogLevel(entry.level);
    if (!this.shouldLog(mappedLevel)) {
      return;
    }

    const redactedEntry = this.enableStructuredLogs 
      ? this.piiRedactionService.redactObject(entry)
      : entry;

    const message = this.formatStructuredMessage(redactedEntry);
    const context = this.getContextString(redactedEntry);

    switch (entry.level) {
      case 'error':
        this.logger.error(message, redactedEntry.error?.stack, context);
        break;
      case 'warn':
        this.logger.warn(message, context);
        break;
      case 'debug':
        this.logger.debug(message, context);
        break;
      case 'verbose':
        this.logger.verbose(message, context);
        break;
      default:
        this.logger.log(message, context);
    }
  }

  chatOperation(entry: ChatLogEntry) {
    const mappedLevel = this.mapLogLevel(entry.level);
    if (!this.shouldLog(mappedLevel)) {
      return;
    }

    const redactedEntry = this.enableStructuredLogs 
      ? this.piiRedactionService.redactObject(entry) as ChatLogEntry
      : entry;

    const message = this.formatChatMessage(redactedEntry);
    const context = `ChatOperation[${redactedEntry.operation}]`;

    switch (redactedEntry.level) {
      case 'error':
        this.logger.error(message, redactedEntry.metadata?.errorMessage, context);
        break;
      case 'warn':
        this.logger.warn(message, context);
        break;
      case 'debug':
        this.logger.debug(message, context);
        break;
      default:
        this.logger.log(message, context);
    }

    if (this.shouldLog('debug')) {
      this.logPerformanceMetrics(redactedEntry.metrics, redactedEntry);
    }
  }

  /**
   * Log de métricas de performance
   */
  performance(
    operation: string, 
    metrics: PerformanceMetrics, 
    context: Partial<LogContext> = {}
  ) {
    const entry: StructuredLogEntry = {
      type: 'performance',
      level: 'info',
      message: `Performance: ${operation}`,
      timestamp: new Date().toISOString(),
      ...context,
      data: {
        operation,
        metrics: {
          ...metrics,
          efficiency: this.calculateEfficiency(metrics),
        }
      }
    };

    this.structured(entry);
  }

  /**
   * Log específico para decisiones RAG
   */
  ragDecision(
    ragData: RagLogData,
    context: Partial<LogContext> = {}
  ) {
    const entry: StructuredLogEntry = {
      type: 'rag_decision',
      level: 'info',
      message: `RAG Decision: ${ragData.usedRag ? 'ENABLED' : 'DISABLED'}${ragData.ragDecisionReason ? ` - ${ragData.ragDecisionReason}` : ''}`,
      timestamp: new Date().toISOString(),
      ...context,
      data: ragData
    };

    this.structured(entry);
  }

  /**
   * Log de ejecución RAG con scores
   */
  ragExecution(
    ragData: RagLogData & { executionTime: number },
    context: Partial<LogContext> = {}
  ) {
    const entry: StructuredLogEntry = {
      type: 'rag_execution',
      level: 'info',
      message: `RAG Execution: ${ragData.documentsRetrieved} docs in ${ragData.executionTime}ms`,
      timestamp: new Date().toISOString(),
      ...context,
      data: ragData
    };

    this.structured(entry);
  }

  /**
   * Log de request/response LLM
   */
  llmOperation(
    operation: 'request' | 'response',
    llmData: LlmLogData & { responseTime?: number },
    context: Partial<LogContext> = {}
  ) {
    const entry: StructuredLogEntry = {
      type: operation === 'request' ? 'llm_request' : 'llm_response',
      level: 'info',
      message: `LLM ${operation}: ${llmData.provider}/${llmData.model} - ${llmData.totalTokens} tokens`,
      timestamp: new Date().toISOString(),
      ...context,
      data: llmData
    };

    this.structured(entry);
  }

  structuredError(
    error: Error,
    context: Partial<LogContext> = {},
    additionalData?: any
  ) {
    const entry: StructuredLogEntry = {
      type: 'error',
      level: 'error',
      message: `Error: ${error.message}`,
      timestamp: new Date().toISOString(),
      ...context,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: (error as any).code,
      },
      data: additionalData
    };

    this.structured(entry);
  }

  // Legacy methods
  log(message: string, context?: string, meta?: any) {
    if (this.shouldLog('log')) {
      this.logger.log(this.formatMessage(message, meta), context);
    }
  }

  error(message: string, trace?: string, context?: string, meta?: any) {
    if (this.shouldLog('error')) {
      this.logger.error(this.formatMessage(message, meta), trace, context);
    }
  }

  warn(message: string, context?: string, meta?: any) {
    if (this.shouldLog('warn')) {
      this.logger.warn(this.formatMessage(message, meta), context);
    }
  }

  debug(message: string, context?: string, meta?: any) {
    if (this.shouldLog('debug')) {
      this.logger.debug(this.formatMessage(message, meta), context);
    }
  }

  timing(operation: string, duration: number, context?: string, meta?: any) {
    const message = `${operation} completed in ${duration}ms`;
    this.log(message, context, { ...meta, duration, operation });
  }

  rag(operation: string, data: any, context = 'RAG') {
    this.log(`RAG ${operation}`, context, {
      operation,
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  llm(operation: string, data: any, context = 'LLM') {
    this.log(`LLM ${operation}`, context, {
      operation,
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  analytics(event: string, data: any, context = 'Analytics') {
    this.log(`Analytics: ${event}`, context, {
      event,
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  // Private methods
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

  private mapLogLevel(level: 'info' | 'warn' | 'error' | 'debug' | 'verbose'): LogLevel {
    const mapping: Record<string, LogLevel> = {
      'info': 'log',
      'warn': 'warn',
      'error': 'error',
      'debug': 'debug',
      'verbose': 'verbose'
    };
    return mapping[level] || 'log';
  }

  private formatStructuredMessage(entry: StructuredLogEntry): string {
    const parts = [entry.message];
    
    if (entry.requestId) {
      parts.push(`[${entry.requestId}]`);
    }
    
    if (entry.botId) {
      parts.push(`[Bot:${entry.botId}]`);
    }
    
    if (entry.conversationId) {
      parts.push(`[Conv:${entry.conversationId.substring(0, 8)}]`);
    }

    return parts.join(' ');
  }

  private formatChatMessage(entry: ChatLogEntry): string {
    const parts = [entry.message];
    
    if (entry.requestId) {
      parts.push(`[${entry.requestId}]`);
    }
    
    if (entry.botId) {
      parts.push(`[Bot:${entry.botId}]`);
    }
    
    if (entry.conversationId) {
      parts.push(`[Conv:${entry.conversationId.substring(0, 8)}]`);
    }

    const metrics = entry.metrics;
    const metricsStr = [
      `${metrics.totalTime}ms`,
      entry.rag?.usedRag ? `RAG:${metrics.ragExecutionTime || 0}ms` : 'NoRAG',
      entry.llm ? `LLM:${metrics.llmTime || 0}ms` : '',
      entry.llm ? `${entry.llm.totalTokens}tok` : '',
      entry.rag?.documentsRetrieved ? `${entry.rag.documentsRetrieved}docs` : ''
    ].filter(Boolean).join(' ');

    parts.push(`[${metricsStr}]`);
    
    return parts.join(' ');
  }

  private getContextString(entry: StructuredLogEntry): string {
    return `${entry.type}${entry.botId ? `[${entry.botId}]` : ''}`;
  }

  private logPerformanceMetrics(metrics: PerformanceMetrics, context: LogContext) {
    const breakdown = [
      `Total: ${metrics.totalTime}ms`,
      metrics.botRetrievalTime ? `Bot: ${metrics.botRetrievalTime}ms` : '',
      metrics.ragDecisionTime ? `RAGDecision: ${metrics.ragDecisionTime}ms` : '',
      metrics.ragExecutionTime ? `RAGExec: ${metrics.ragExecutionTime}ms` : '',
      metrics.llmTime ? `LLM: ${metrics.llmTime}ms` : '',
      metrics.persistenceTime ? `Persist: ${metrics.persistenceTime}ms` : '',
      metrics.transactionTime ? `Transaction: ${metrics.transactionTime}ms` : '',
      metrics.analyticsTime ? `Analytics: ${metrics.analyticsTime}ms` : ''
    ].filter(Boolean).join(', ');

    this.debug(`Performance breakdown: ${breakdown}`, `Metrics[${context.requestId}]`);
  }

  /**
   * Calcular eficiencia de operación
   */
  private calculateEfficiency(metrics: PerformanceMetrics): {
    ragEfficiency?: number;
    llmEfficiency?: number;
    overallEfficiency: number;
  } {
    const result: any = {};

    // Eficiencia RAG (tiempo vs documentos recuperados)
    if (metrics.ragExecutionTime && metrics.ragExecutionTime > 0) {
      result.ragEfficiency = metrics.ragExecutionTime;
    }

    // Eficiencia LLM (tiempo vs tokens)
    if (metrics.llmTime && metrics.llmTime > 0) {
      result.llmEfficiency = metrics.llmTime;
    }

    // Eficiencia general (0-100)
    const totalOptimalTime = 500; // Tiempo óptimo esperado en ms
    result.overallEfficiency = Math.max(0, Math.min(100, 
      ((totalOptimalTime / metrics.totalTime) * 100)
    ));

    return result;
  }
}
