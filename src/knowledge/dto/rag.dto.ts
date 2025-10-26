import { IsString, IsOptional, IsNumber, IsObject, IsArray, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class QueryRagDto {
  @ApiProperty({ description: 'Consulta del usuario', example: '¿Cuáles son los métodos de pago?' })
  @IsString()
  query: string;

  @ApiProperty({ description: 'ID del bot que realizará la búsqueda' })
  @IsString()
  botId: string;

  @ApiPropertyOptional({ description: 'ID del usuario (si aplica)' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'ID de la sesión (si aplica)' })
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiPropertyOptional({ description: 'Número de documentos a recuperar', default: 5, minimum: 1 })
  @IsOptional()
  @IsNumber()
  topK?: number = 5;

  @ApiPropertyOptional({ description: 'Umbral mínimo de score de similitud', default: 0.7, minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber()
  scoreThreshold?: number = 0.7;

  @ApiPropertyOptional({ description: 'Forzar uso de RAG aunque el policy lo desactive', default: false })
  @IsOptional()
  @IsBoolean()
  forceRag?: boolean;

  @ApiPropertyOptional({ description: 'Filtros adicionales para la búsqueda', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  filters?: Record<string, any>;
}

export class IngestDocumentDto {
  @ApiProperty({ description: 'Contenido del documento a indexar', example: 'Este es el texto del documento...' })
  @IsString()
  content: string;

  @ApiProperty({ description: 'ID del bot/colección donde se indexará' })
  @IsString()
  botId: string;

  @ApiPropertyOptional({ description: 'Fuente del documento', example: 'faq.pdf' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({ description: 'Metadatos asociados al documento', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Tamaño de chunk para segmentación', default: 1000 })
  @IsOptional()
  @IsNumber()
  chunkSize?: number = 1000;

  @ApiPropertyOptional({ description: 'Solape entre chunks', default: 200 })
  @IsOptional()
  @IsNumber()
  chunkOverlap?: number = 200;
}