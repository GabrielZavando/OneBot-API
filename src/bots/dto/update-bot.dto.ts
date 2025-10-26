import { 
  IsString, 
  IsOptional, 
  IsBoolean, 
  IsObject, 
  IsUUID,
  MinLength,
  MaxLength,
  ValidateNested
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para actualizar un bot existente.
 * Todos los campos son opcionales - solo se actualizan los enviados.
 * 
 * Flujo típico:
 * 1. POST /bots { name: "Mi Bot" } → Crea bot básico
 * 2. PATCH /bots/:id { description, systemPrompt, profiles } → Configura el bot
 * 3. PATCH /bots/:id { isActive: false } → Activa/desactiva
 */
export class UpdateBotDto {
  @ApiPropertyOptional({ 
    description: 'Nombre del bot', 
    minLength: 2, 
    maxLength: 100, 
    example: 'Asistente de Ventas Pro' 
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @ApiPropertyOptional({ 
    description: 'Descripción del bot', 
    maxLength: 500, 
    example: 'Bot especializado en ventas y atención al cliente' 
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La descripción no puede superar los 500 caracteres' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @ApiPropertyOptional({ 
    description: 'System prompt - Instrucciones para el LLM sobre cómo debe comportarse el bot', 
    maxLength: 4000,
    example: 'Eres un asistente experto en ventas. Siempre mantén un tono profesional y amigable. Tu objetivo es ayudar a los clientes a encontrar el producto perfecto para sus necesidades.' 
  })
  @IsOptional()
  @IsString()
  @MaxLength(4000, { message: 'El system prompt no puede superar los 4000 caracteres' })
  @Transform(({ value }) => value?.trim())
  systemPrompt?: string;

  @ApiPropertyOptional({ 
    description: 'ID del perfil LLM asociado (proveedor de IA: OpenAI, Gemini, Anthropic)', 
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @IsOptional()
  @IsString()
  @IsUUID('4', { message: 'El llmProfileId debe ser un UUID válido' })
  llmProfileId?: string;

  @ApiPropertyOptional({ 
    description: 'ID del perfil de vectorstore asociado (configuración RAG y embeddings)', 
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsOptional()
  @IsString()
  @IsUUID('4', { message: 'El vectorstoreProfileId debe ser un UUID válido' })
  vectorstoreProfileId?: string;

  @ApiPropertyOptional({ 
    description: 'ID del perfil de UI asociado (tema, posición, comportamiento del widget)', 
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsOptional()
  @IsString()
  @IsUUID('4', { message: 'El uiProfileId debe ser un UUID válido' })
  uiProfileId?: string;

  @ApiPropertyOptional({ 
    description: 'Habilitar RAG (Retrieval Augmented Generation) para usar documentos de conocimiento',
    example: true
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  useVectorstore?: boolean;

  @ApiPropertyOptional({ 
    description: 'Estado del bot - Si está activo puede recibir mensajes',
    example: true
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;

  @ApiPropertyOptional({ 
    description: 'Configuraciones adicionales del bot (mensaje de bienvenida, límites, etc.)', 
    type: 'object', 
    additionalProperties: true,
    example: { 
      welcomeMessage: '¡Hola! ¿En qué puedo ayudarte hoy?',
      maxMessagesPerDay: 100,
      allowedOrigins: ['https://miempresa.com']
    }
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => Object)
  settings?: Record<string, any>;
}