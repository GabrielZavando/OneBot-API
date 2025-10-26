import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';
import { LoggerService } from '../utils/logger.service';
import { v4 as uuidv4 } from 'uuid';

/**
 * Interceptor para logging estructurado con trazabilidad completa
 * - Genera requestId único para cada request
 * - Captura contexto de request/response
 * - Log automático de operaciones HTTP
 * - Métricas de performance por endpoint
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const startTime = Date.now();

    // Generar requestId único y añadirlo al request
    const requestId = uuidv4().substring(0, 8);
    (request as any).requestId = requestId;

    // Extraer contexto de la request
    const method = request.method;
    const url = request.url;
    const userAgent = request.get('User-Agent') || '';
    const ip = request.ip || request.connection.remoteAddress;
    const botId = this.extractBotId(request);
    const conversationId = this.extractConversationId(request);

    // Log de inicio de request
    this.logger.structured({
      type: 'http_request',
      level: 'info',
      message: `HTTP ${method} ${url}`,
      timestamp: new Date().toISOString(),
      requestId,
      botId,
      conversationId,
      data: {
        method,
        url,
        userAgent: userAgent.substring(0, 100), // Truncar para evitar logs muy largos
        ip: this.maskIp(ip || ''),
        contentLength: request.get('Content-Length'),
        contentType: request.get('Content-Type'),
      },
    });

    return next.handle().pipe(
      tap({
        next: (responseData) => {
          const endTime = Date.now();
          const duration = endTime - startTime;

          // Log de respuesta exitosa
          this.logger.structured({
            type: 'http_response',
            level: 'info',
            message: `HTTP ${method} ${url} - ${response.statusCode} (${duration}ms)`,
            timestamp: new Date().toISOString(),
            requestId,
            botId,
            conversationId,
            data: {
              method,
              url,
              statusCode: response.statusCode,
              duration,
              contentLength: response.get('Content-Length'),
              responseSize: this.estimateResponseSize(responseData),
            },
          });

          // Log de performance si es lento
          if (duration > 1000) {
            this.logger.structured({
              type: 'performance_warning',
              level: 'warn',
              message: `Slow request detected: ${method} ${url} took ${duration}ms`,
              timestamp: new Date().toISOString(),
              requestId,
              botId,
              conversationId,
              data: {
                method,
                url,
                duration,
                threshold: 1000,
              },
            });
          }
        },
        error: (error) => {
          const endTime = Date.now();
          const duration = endTime - startTime;

          // Log de error de respuesta
          this.logger.structuredError(
            error,
            {
              requestId,
              botId,
              conversationId,
            },
            {
              method,
              url,
              duration,
              statusCode: response.statusCode || 500,
            }
          );
        },
      })
    );
  }

  /**
   * Extraer botId del request (desde parámetros, headers o body)
   */
  private extractBotId(request: Request): string | undefined {
    // Desde parámetros de URL
    if (request.params?.botId) {
      return request.params.botId;
    }

    // Desde query parameters
    if (request.query?.botId) {
      return request.query.botId as string;
    }

    // Desde headers
    if (request.headers['x-bot-id']) {
      return request.headers['x-bot-id'] as string;
    }

    // Desde body (para POST/PUT requests)
    if (request.body?.botId) {
      return request.body.botId;
    }

    return undefined;
  }

  /**
   * Extraer conversationId del request
   */
  private extractConversationId(request: Request): string | undefined {
    // Desde parámetros de URL
    if (request.params?.conversationId) {
      return request.params.conversationId;
    }

    // Desde query parameters
    if (request.query?.conversationId) {
      return request.query.conversationId as string;
    }

    // Desde headers
    if (request.headers['x-conversation-id']) {
      return request.headers['x-conversation-id'] as string;
    }

    // Desde body
    if (request.body?.conversationId) {
      return request.body.conversationId;
    }

    return undefined;
  }

  /**
   * Enmascarar IP para proteger privacidad
   */
  private maskIp(ip: string): string {
    if (!ip) return '';
    
    // IPv4: mantener solo los primeros dos octetos
    if (ip.includes('.')) {
      const parts = ip.split('.');
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.***.*`;
      }
    }
    
    // IPv6: mantener solo los primeros 4 segmentos
    if (ip.includes(':')) {
      const parts = ip.split(':');
      if (parts.length >= 4) {
        return `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3]}:***:***:***:***`;
      }
    }
    
    return ip.substring(0, 8) + '***';
  }

  /**
   * Estimar tamaño de respuesta para métricas
   */
  private estimateResponseSize(responseData: any): number {
    if (!responseData) return 0;
    
    try {
      if (typeof responseData === 'string') {
        return responseData.length;
      }
      
      if (typeof responseData === 'object') {
        return JSON.stringify(responseData).length;
      }
      
      return 0;
    } catch {
      return 0;
    }
  }
}