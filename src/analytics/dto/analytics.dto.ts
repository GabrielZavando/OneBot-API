import { IsString, IsOptional, IsDateString, IsIn, IsNumber, IsObject, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para consultar métricas
 */
export class GetMetricsDto {
  @ApiPropertyOptional({ description: 'Periodo de tiempo', enum: ['today', 'week', 'month', 'year', 'custom'] })
  @IsOptional()
  @IsIn(['today', 'week', 'month', 'year', 'custom'])
  period?: 'today' | 'week' | 'month' | 'year' | 'custom';

  @ApiPropertyOptional({ description: 'Fecha inicio (ISO)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Fecha fin (ISO)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'ID del bot a filtrar' })
  @IsOptional()
  @IsString()
  botId?: string;

  @ApiPropertyOptional({ description: 'Granularidad', enum: ['day', 'hour', 'week', 'month'] })
  @IsOptional()
  @IsIn(['day', 'hour', 'week', 'month'])
  granularity?: 'day' | 'hour' | 'week' | 'month';
}

/**
 * DTO para crear evento de analytics
 */
export class CreateAnalyticsEventDto {
  @ApiProperty({ description: 'Tipo de evento', enum: ['conversation_started', 'message_sent', 'rag_query', 'llm_request', 'error', 'widget_loaded'] })
  @IsString()
  @IsIn(['conversation_started', 'message_sent', 'rag_query', 'llm_request', 'error', 'widget_loaded'])
  eventType: 'conversation_started' | 'message_sent' | 'rag_query' | 'llm_request' | 'error' | 'widget_loaded';

  @ApiPropertyOptional({ description: 'ID del bot' })
  @IsOptional()
  @IsString()
  botId?: string;

  @ApiPropertyOptional({ description: 'ID de la conversación' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiProperty({ description: 'Datos del evento', type: 'object', additionalProperties: true })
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

  @ApiPropertyOptional({ description: 'Contexto de captura', type: 'object', additionalProperties: true })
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
  @ApiPropertyOptional({ description: 'Tipo de evento a filtrar', enum: ['conversation_started', 'message_sent', 'rag_query', 'llm_request', 'error', 'widget_loaded'] })
  @IsOptional()
  @IsIn(['conversation_started', 'message_sent', 'rag_query', 'llm_request', 'error', 'widget_loaded'])
  eventType?: string;

  @ApiPropertyOptional({ description: 'ID del bot' })
  @IsOptional()
  @IsString()
  botId?: string;

  @ApiPropertyOptional({ description: 'ID de la conversación' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiPropertyOptional({ description: 'Fecha inicio (ISO)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Fecha fin (ISO)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Límite de resultados', minimum: 1, maximum: 1000 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  @Transform(({ value }) => parseInt(value))
  limit?: number;

  @ApiPropertyOptional({ description: 'Cursor para paginación' })
  @IsOptional()
  @IsString()
  cursor?: string;
}

/**
 * DTO para configurar alertas
 */
export class CreateAlertConfigDto {
  @ApiProperty({ description: 'Nombre de la alerta' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'ID del bot' })
  @IsOptional()
  @IsString()
  botId?: string;

  @ApiProperty({ description: 'Condiciones de la alerta', type: 'object', additionalProperties: true })
  @IsObject()
  conditions: {
    metric: 'cost' | 'response_time' | 'error_rate' | 'token_usage';
    operator: '>' | '<' | '>=' | '<=' | '==';
    threshold: number;
    period: 'hour' | 'day' | 'week' | 'month';
  };

  @ApiProperty({ description: 'Acciones a ejecutar', type: 'object', additionalProperties: true })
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
  @ApiPropertyOptional({ description: 'Nombre de la alerta' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Condiciones', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  conditions?: {
    metric?: 'cost' | 'response_time' | 'error_rate' | 'token_usage';
    operator?: '>' | '<' | '>=' | '<=' | '==';
    threshold?: number;
    period?: 'hour' | 'day' | 'week' | 'month';
  };

  @ApiPropertyOptional({ description: 'Acciones', type: 'object', additionalProperties: true })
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
  @ApiProperty({ description: 'Nombre del reporte' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Descripción del reporte' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'ID del bot' })
  @IsOptional()
  @IsString()
  botId?: string;

  @ApiProperty({ description: 'Frecuencia', enum: ['daily', 'weekly', 'monthly'] })
  @IsIn(['daily', 'weekly', 'monthly'])
  frequency: 'daily' | 'weekly' | 'monthly';

  @ApiProperty({ description: 'Métricas incluidas', type: 'object', additionalProperties: true })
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

  @ApiProperty({ description: 'Destino de entrega', type: 'object', additionalProperties: true })
  @IsObject()
  delivery: {
    email?: string;
    webhook?: string;
    format: 'json' | 'csv' | 'pdf';
  };
}