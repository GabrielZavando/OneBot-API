import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject, IsBoolean, IsUUID } from 'class-validator';
import { ChatMessageRequest } from '../interfaces/chat.interface';

export class ChatMessageDto implements Omit<ChatMessageRequest, ''> {
  @IsString()
  botId: string;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsObject()
  context?: {
    userAgent?: string;
    ip?: string;
    sessionId?: string;
    metadata?: Record<string, any>;
  };

  @IsOptional()
  @IsObject()
  overrides?: {
    useRag?: boolean;
    llmConfig?: any;
    ragPolicy?: any;
  };
}

/**
 * DTO para procesar un mensaje de chat
 */
export class ProcessMessageDto {
  @ApiProperty({ 
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID del bot que procesará el mensaje (UUID generado por el backend)' 
  })
  @IsString()
  @IsUUID('4', { message: 'El botId debe ser un UUID válido' })
  botId: string;

  @ApiPropertyOptional({ 
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID de la conversación existente (opcional, UUID generado por el backend)' 
  })
  @IsOptional()
  @IsString()
  @IsUUID('4', { message: 'El conversationId debe ser un UUID válido' })
  conversationId?: string;

  @ApiProperty({ 
    example: '¿Cuáles son los requisitos para abrir una cuenta empresarial?',
    description: 'Mensaje del usuario' 
  })
  @IsString()
  message: string;

  @ApiPropertyOptional({ 
    description: 'Contexto adicional del mensaje',
    example: {
      userAgent: 'Mozilla/5.0...',
      sessionId: 'session_123',
      metadata: { source: 'widget' }
    }
  })
  @IsOptional()
  @IsObject()
  context?: {
    userAgent?: string;
    ip?: string;
    sessionId?: string;
    metadata?: Record<string, any>;
  };

  @ApiPropertyOptional({ 
    description: 'Configuraciones override para este mensaje',
    example: {
      useRag: true,
      llmConfig: { temperature: 0.5 }
    }
  })
  @IsOptional()
  @IsObject()
  overrides?: {
    useRag?: boolean;
    llmConfig?: any;
    ragPolicy?: any;
  };
}

/**
 * DTO para streaming de mensajes
 */
export class ProcessMessageStreamDto extends ProcessMessageDto {
  @ApiProperty({ 
    example: true,
    description: 'Habilitar streaming de la respuesta' 
  })
  @IsBoolean()
  stream: true;
}

/**
 * DTO de respuesta de procesamiento
 */
export class ChatMessageResponseDto {
  @ApiProperty({ example: 'conv_123e4567-e89b-12d3-a456-426614174000' })
  conversationId: string;

  @ApiProperty({ example: 'msg_user_123e4567-e89b-12d3-a456-426614174000' })
  userMessageId: string;

  @ApiProperty({ example: 'msg_asst_123e4567-e89b-12d3-a456-426614174000' })
  assistantMessageId: string;

  @ApiProperty({ 
    example: 'Para abrir una cuenta empresarial necesitas: 1) Documento de constitución, 2) RUT de la empresa...' 
  })
  response: string;

  @ApiProperty({ example: true })
  usedRag: boolean;

  @ApiPropertyOptional()
  ragContext?: any;

  @ApiProperty({
    example: {
      totalTime: 1250,
      ragTime: 300,
      llmTime: 800,
      tokenUsage: {
        promptTokens: 150,
        completionTokens: 85,
        totalTokens: 235
      },
      estimatedCost: 0.00047
    }
  })
  metrics: {
    totalTime: number;
    ragTime?: number;
    llmTime: number;
    tokenUsage: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
    estimatedCost: number;
  };

  @ApiProperty({
    example: {
      ragDecisionReason: 'direct_question',
      documentsRetrieved: 3,
      llmProvider: 'openai',
      llmModel: 'gpt-4o-mini'
    }
  })
  metadata: {
    ragDecisionReason?: string;
    documentsRetrieved?: number;
    llmProvider: string;
    llmModel: string;
  };
}