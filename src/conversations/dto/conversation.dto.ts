import { IsString, IsOptional, IsObject, IsIn, IsNumber, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateConversationDto {
  @ApiPropertyOptional({ description: 'ID del bot asociado', example: 'b3f3e0e2-6d7a-4e63-9d1c-2e0a9f3a1c5b' })
  @IsOptional()
  @IsString()
  botId?: string;

  @ApiPropertyOptional({ description: 'Título de la conversación', example: 'Consulta sobre precios' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Metadatos adicionales de la conversación', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class SendMessageDto {
  @ApiProperty({ description: 'Rol del mensaje', enum: ['user', 'assistant', 'system'] })
  @IsIn(['user', 'assistant', 'system'])
  role: 'user' | 'assistant' | 'system';

  @ApiProperty({ description: 'Contenido del mensaje', example: 'Hola, ¿qué planes tienen?' })
  @IsString()
  content: string;

  @ApiPropertyOptional({ description: 'Metadatos de RAG usados en la respuesta', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  ragMetadata?: {
    usedRag: boolean;
    documentsUsed?: number;
    retrievalTime?: number;
    ragDecisionReason?: string;
    sources?: string[];
  };

  @ApiPropertyOptional({ description: 'Uso de tokens de la petición/respuesta', type: 'object', additionalProperties: true, example: { promptTokens: 123, completionTokens: 456, totalTokens: 579 } })
  @IsOptional()
  @IsObject()
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };

  @ApiPropertyOptional({ description: 'Metadatos del LLM (proveedor/modelo/temperatura/tiempos)', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  llmMetadata?: {
    provider: string;
    model: string;
    temperature?: number;
    executionTime: number;
    finishReason?: string;
  };

  @ApiPropertyOptional({ description: 'Costo aproximado de la respuesta', minimum: 0, example: 0.0023 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @ApiPropertyOptional({ description: 'Metadatos libres', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class UpdateConversationDto {
  @ApiPropertyOptional({ description: 'Nuevo título de la conversación' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Metadatos adicionales', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}