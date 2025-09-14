import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsObject, IsUUID } from 'class-validator';

export class ChatMessageDto {
  @ApiProperty({ example: 'chatbot-uuid', description: 'ID del chatbot a usar' })
  @IsString()
  @IsUUID()
  chatbotId: string;

  @ApiProperty({ example: 'Hola, ¿cómo estás?', description: 'Mensaje del usuario' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ example: 'conversation-uuid', description: 'ID de conversación existente (opcional)' })
  @IsOptional()
  @IsString()
  @IsUUID()
  conversationId?: string;

  @ApiPropertyOptional({ example: false, description: 'Habilitar streaming de la respuesta' })
  @IsOptional()
  @IsBoolean()
  stream?: boolean;

  @ApiPropertyOptional({ type: Object, description: 'Metadatos adicionales' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class ChatResponseDto {
  @ApiProperty({ example: 'conversation-uuid' })
  conversationId: string;

  @ApiProperty({ example: 'message-uuid' })
  messageId: string;

  @ApiProperty({ example: 'Hola! Estoy bien, gracias por preguntar.' })
  response: string;

  @ApiPropertyOptional({ type: Object })
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };

  @ApiPropertyOptional({ type: Object })
  metadata?: Record<string, any>;
}
