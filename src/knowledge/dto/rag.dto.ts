import { IsString, IsOptional, IsNumber, IsObject, IsArray, IsBoolean } from 'class-validator';

export class QueryRagDto {
  @IsString()
  query: string;

  @IsString()
  botId: string;

  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  sessionId?: string;

  @IsOptional()
  @IsNumber()
  topK?: number = 5;

  @IsOptional()
  @IsNumber()
  scoreThreshold?: number = 0.7;

  @IsOptional()
  @IsBoolean()
  forceRag?: boolean;

  @IsOptional()
  @IsObject()
  filters?: Record<string, any>;
}

export class IngestDocumentDto {
  @IsString()
  content: string;

  @IsString()
  botId: string;

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @IsOptional()
  @IsNumber()
  chunkSize?: number = 1000;

  @IsOptional()
  @IsNumber()
  chunkOverlap?: number = 200;
}