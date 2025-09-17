import { IsString, IsOptional, IsObject, IsIn, IsNumber, Min } from 'class-validator';

export class CreateConversationDto {
  @IsOptional()
  @IsString()
  botId?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class SendMessageDto {
  @IsIn(['user', 'assistant', 'system'])
  role: 'user' | 'assistant' | 'system';

  @IsString()
  content: string;

  @IsOptional()
  @IsObject()
  ragMetadata?: {
    usedRag: boolean;
    documentsUsed?: number;
    retrievalTime?: number;
    ragDecisionReason?: string;
    sources?: string[];
  };

  @IsOptional()
  @IsObject()
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };

  @IsOptional()
  @IsObject()
  llmMetadata?: {
    provider: string;
    model: string;
    temperature?: number;
    executionTime: number;
    finishReason?: string;
  };

  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class UpdateConversationDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}