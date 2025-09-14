import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString, IsOptional, IsBoolean, IsNumber, Min, Max, IsObject, IsUrl,
  IsIn, ValidateNested, IsArray, ArrayMaxSize, IsInt, ValidatorConstraint,
  ValidatorConstraintInterface, Validate
} from 'class-validator';
import { Type } from 'class-transformer';

/* ---------- DTOs Anidados ---------- */
export class ChatbotUiDto {
  @ApiPropertyOptional({ enum: ['light', 'dark'], default: 'light' })
  @IsOptional()
  @IsIn(['light', 'dark'])
  theme?: 'light' | 'dark';

  @ApiPropertyOptional({ enum: ['bottom-right', 'bottom-left'], default: 'bottom-right' })
  @IsOptional()
  @IsIn(['bottom-right', 'bottom-left'])
  position?: 'bottom-right' | 'bottom-left';

  @ApiPropertyOptional({ example: '#0ea5e9', description: 'Color principal en formato HEX' })
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @ApiPropertyOptional({ example: 'Hola, ¿en qué puedo ayudarte?' })
  @IsOptional()
  @IsString()
  welcomeMessage?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  rounded?: boolean;

  @ApiPropertyOptional({ example: 360, minimum: 240 })
  @IsOptional()
  @IsInt()
  @Min(240)
  width?: number;

  @ApiPropertyOptional({ example: 520, minimum: 320 })
  @IsOptional()
  @IsInt()
  @Min(320)
  height?: number;

  @ApiPropertyOptional({ example: '💬', description: 'Texto o emoji para el botón launcher' })
  @IsOptional()
  @IsString()
  launcherIcon?: string;
}
export class VectorStoreConfigDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  enabled: boolean;

  @ApiPropertyOptional({ example: 'support_docs' })
  @IsOptional()
  @IsString()
  collection?: string;

  @ApiPropertyOptional({ example: 1536 })
  @IsOptional()
  @IsInt()
  @Min(1)
  vectorSize?: number;
}

export class ToolSchemaDto {
  @ApiProperty({ example: 'get_weather' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Get current weather for a location' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  parameters?: Record<string, any>;
}

/* ---------- Configuraciones por Proveedor ---------- */
export class OpenAIConfigDto {
  @ApiProperty({ example: 'gpt-4o' })
  @IsString()
  model: string;

  @ApiPropertyOptional({ example: 0.7, minimum: 0, maximum: 2 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @ApiPropertyOptional({ example: 1.0, minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  topP?: number;

  @ApiPropertyOptional({ example: 1024, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxTokens?: number;

  @ApiPropertyOptional({ example: 0.5, minimum: -2, maximum: 2 })
  @IsOptional()
  @IsNumber()
  @Min(-2)
  @Max(2)
  presencePenalty?: number;

  @ApiPropertyOptional({ example: 0.2, minimum: -2, maximum: 2 })
  @IsOptional()
  @IsNumber()
  @Min(-2)
  @Max(2)
  frequencyPenalty?: number;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  logitBias?: Record<string, number>;

  @ApiPropertyOptional({ type: [String], maxItems: 8 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  stopSequences?: string[];

  @ApiPropertyOptional({ type: [ToolSchemaDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ToolSchemaDto)
  tools?: ToolSchemaDto[];

  @ApiPropertyOptional({ example: 'auto' })
  @IsOptional()
  @IsString()
  toolChoice?: 'auto' | 'none' | string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  responseFormat?: { type: 'text' | 'json_object' };

  @ApiPropertyOptional({ example: false, description: 'Habilitar streaming de respuestas (Server-Sent Events)' })
  @IsOptional()
  @IsBoolean()
  stream?: boolean;

  @ApiPropertyOptional({ type: Object, description: 'Opciones adicionales para streaming' })
  @IsOptional()
  @IsObject()
  streamOptions?: {
    includeUsage?: boolean;  // Incluir métricas de uso en el stream
  };
}

export class GeminiConfigDto {
  @ApiProperty({ example: 'gemini-1.5-pro' })
  @IsString()
  model: string;

  @ApiPropertyOptional({ example: 0.8, minimum: 0, maximum: 2 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @ApiPropertyOptional({ example: 1.0, minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  topP?: number;

  @ApiPropertyOptional({ example: 40, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  topK?: number;

  @ApiPropertyOptional({ example: 1024, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxOutputTokens?: number;

  @ApiPropertyOptional({ type: [String], maxItems: 8 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  stopSequences?: string[];

  @ApiPropertyOptional({ type: [ToolSchemaDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ToolSchemaDto)
  tools?: ToolSchemaDto[];

  @ApiPropertyOptional({ example: 'application/json' })
  @IsOptional()
  @IsString()
  responseMimeType?: string;

  @ApiPropertyOptional({ example: false, description: 'Habilitar streaming de respuestas' })
  @IsOptional()
  @IsBoolean()
  stream?: boolean;
}

export class AnthropicConfigDto {
  @ApiProperty({ example: 'claude-3-5-sonnet-20240620' })
  @IsString()
  model: string;

  @ApiPropertyOptional({ example: 0.7, minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  temperature?: number;

  @ApiPropertyOptional({ example: 1.0, minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  topP?: number;

  @ApiPropertyOptional({ example: 40, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  topK?: number;

  @ApiPropertyOptional({ example: 1024, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxTokens?: number;

  @ApiPropertyOptional({ type: [String], maxItems: 8 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  stopSequences?: string[];

  @ApiPropertyOptional({ type: [ToolSchemaDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ToolSchemaDto)
  tools?: ToolSchemaDto[];

  @ApiPropertyOptional({ example: 'auto' })
  @IsOptional()
  @IsString()
  toolChoice?: 'auto' | 'any' | 'none' | string;

  @ApiPropertyOptional({ example: false, description: 'Habilitar streaming de respuestas' })
  @IsOptional()
  @IsBoolean()
  stream?: boolean;
}

/* ---------- Validación Discriminada ---------- */
@ValidatorConstraint({ name: 'ProviderConfigValidator', async: false })
export class ProviderConfigValidator implements ValidatorConstraintInterface {
  validate(dto: CreateChatbotDto): boolean {
    console.log('=== PROVIDER CONFIG VALIDATOR DEBUG ===');
    console.log('DTO received:', JSON.stringify(dto, null, 2));
    
    // Verificar que dto existe y tiene las propiedades necesarias
    if (!dto || typeof dto !== 'object') {
      console.log('DTO is null, undefined or not an object');
      return false;
    }

    const { llmProvider, openai, gemini, anthropic } = dto;
    
    console.log('llmProvider:', llmProvider);
    console.log('openai config:', JSON.stringify(openai, null, 2));
    console.log('gemini config:', JSON.stringify(gemini, null, 2));
    console.log('anthropic config:', JSON.stringify(anthropic, null, 2));

    // Verificar que llmProvider existe
    if (!llmProvider) {
      console.log('llmProvider is missing');
      return false;
    }

    // Verificar que existe exactamente la config del proveedor seleccionado
    let result = false;
    switch (llmProvider) {
      case 'openai':
        result = !!openai && !gemini && !anthropic;
        console.log(`OpenAI validation: openai=${!!openai}, !gemini=${!gemini}, !anthropic=${!anthropic}, result=${result}`);
        break;
      case 'gemini':
        result = !!gemini && !openai && !anthropic;
        console.log(`Gemini validation: gemini=${!!gemini}, !openai=${!openai}, !anthropic=${!anthropic}, result=${result}`);
        break;
      case 'anthropic':
        result = !!anthropic && !openai && !gemini;
        console.log(`Anthropic validation: anthropic=${!!anthropic}, !openai=${!openai}, !gemini=${!gemini}, result=${result}`);
        break;
      default:
        console.log(`Unknown provider: ${llmProvider}`);
        result = false;
    }
    
    console.log('=== END PROVIDER CONFIG VALIDATOR DEBUG ===');
    return result;
  }

  defaultMessage(): string {
    return 'Provider config must match llmProvider field and no other provider configs should be present';
  }
}

/* ---------- DTO Principal ---------- */
export class CreateChatbotDto {
  @ApiProperty({ example: 'Soporte comercial', description: 'Nombre del asistente' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Asistente encargado de...', description: 'Descripción breve' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'You are a helpful assistant...', description: 'System prompt para el LLM' })
  @IsString()
  systemPrompt: string;

  @ApiPropertyOptional({ 
    example: 'https://example.com/avatar.png', 
    description: 'URL externa del avatar (solo si no se sube archivo)' 
  })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiPropertyOptional({ type: ChatbotUiDto, description: 'Configuración de estilos/UI del widget' })
  @IsOptional()
  @ValidateNested()
  @Type(() => ChatbotUiDto)
  ui?: ChatbotUiDto;

  @ApiProperty({ 
    example: 'openai', 
    description: 'Proveedor LLM',
    enum: ['openai', 'gemini', 'anthropic']
  })
  @IsString()
  @IsIn(['openai', 'gemini', 'anthropic'])
  llmProvider: 'openai' | 'gemini' | 'anthropic';

  @ApiPropertyOptional({ type: VectorStoreConfigDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => VectorStoreConfigDto)
  vectorstore?: VectorStoreConfigDto;

  @ApiPropertyOptional({ example: true, description: 'Si está activo' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  // Configuraciones específicas por proveedor
  @ApiPropertyOptional({ type: OpenAIConfigDto, description: 'Configuración específica para OpenAI' })
  @IsOptional()
  @ValidateNested()
  @Type(() => OpenAIConfigDto)
  openai?: OpenAIConfigDto;

  @ApiPropertyOptional({ type: GeminiConfigDto, description: 'Configuración específica para Gemini' })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeminiConfigDto)
  gemini?: GeminiConfigDto;

  @ApiPropertyOptional({ type: AnthropicConfigDto, description: 'Configuración específica para Anthropic' })
  @IsOptional()
  @ValidateNested()
  @Type(() => AnthropicConfigDto)
  anthropic?: AnthropicConfigDto;

  // Validación discriminada deshabilitada temporalmente para debugging
  // @Validate(ProviderConfigValidator)
  // private _providerConfigValidation?: any;
}
