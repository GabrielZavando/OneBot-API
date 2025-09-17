import { IsString, IsOptional, IsDateString, IsIn, IsNumber, IsObject, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO para consultar métricas
 */
export class GetMetricsDto {
  @IsOptional()
  @IsIn(['today', 'week', 'month', 'year', 'custom'])
  period?: 'today' | 'week' | 'month' | 'year' | 'custom';

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  botId?: string;

  @IsOptional()
  @IsIn(['day', 'hour', 'week', 'month'])
  granularity?: 'day' | 'hour' | 'week' | 'month';
}

/**
 * DTO para crear evento de analytics
 */
export class CreateAnalyticsEventDto {
  @IsString()
  @IsIn(['conversation_started', 'message_sent', 'rag_query', 'llm_request', 'error', 'widget_loaded'])
  eventType: 'conversation_started' | 'message_sent' | 'rag_query' | 'llm_request' | 'error' | 'widget_loaded';

  @IsOptional()
  @IsString()
  botId?: string;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsObject()
  data: {
    messageId?: string;
    role?: 'user' | 'assistant' | 'system';
    tokenUsage?: {
      prompt: number;
      completion: number;
      total: number;
    };
    cost?: number;
    responseTime?: number;
    ragData?: {
      query: string;
      documentsFound: number;
      retrievalTime: number;
      success: boolean;
    };
    llmData?: {
      provider: string;
      model: string;
      temperature?: number;
      success: boolean;
      error?: string;
    };
    widgetData?: {
      configId?: string;
      userAgent?: string;
      referrer?: string;
      screenSize?: string;
    };
    metadata?: Record<string, any>;
  };

  @IsOptional()
  @IsObject()
  context?: {
    userAgent?: string;
    ip?: string;
    country?: string;
    city?: string;
    device?: 'desktop' | 'mobile' | 'tablet';
  };
}

/**
 * DTO para obtener eventos
 */
export class GetEventsDto {
  @IsOptional()
  @IsIn(['conversation_started', 'message_sent', 'rag_query', 'llm_request', 'error', 'widget_loaded'])
  eventType?: string;

  @IsOptional()
  @IsString()
  botId?: string;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  @Transform(({ value }) => parseInt(value))
  limit?: number;

  @IsOptional()
  @IsString()
  cursor?: string;
}

/**
 * DTO para configurar alertas
 */
export class CreateAlertConfigDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  botId?: string;

  @IsObject()
  conditions: {
    metric: 'cost' | 'response_time' | 'error_rate' | 'token_usage';
    operator: '>' | '<' | '>=' | '<=' | '==';
    threshold: number;
    period: 'hour' | 'day' | 'week' | 'month';
  };

  @IsObject()
  actions: {
    email?: string;
    webhook?: string;
    slack?: string;
  };
}

/**
 * DTO para actualizar configuración de alerta
 */
export class UpdateAlertConfigDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsObject()
  conditions?: {
    metric?: 'cost' | 'response_time' | 'error_rate' | 'token_usage';
    operator?: '>' | '<' | '>=' | '<=' | '==';
    threshold?: number;
    period?: 'hour' | 'day' | 'week' | 'month';
  };

  @IsOptional()
  @IsObject()
  actions?: {
    email?: string;
    webhook?: string;
    slack?: string;
  };
}

/**
 * DTO para reportes personalizados
 */
export class CreateReportDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  botId?: string;

  @IsIn(['daily', 'weekly', 'monthly'])
  frequency: 'daily' | 'weekly' | 'monthly';

  @IsObject()
  metrics: {
    conversations?: boolean;
    messages?: boolean;
    tokens?: boolean;
    costs?: boolean;
    ragPerformance?: boolean;
    responseTime?: boolean;
    errorRate?: boolean;
  };

  @IsObject()
  delivery: {
    email?: string;
    webhook?: string;
    format: 'json' | 'csv' | 'pdf';
  };
}