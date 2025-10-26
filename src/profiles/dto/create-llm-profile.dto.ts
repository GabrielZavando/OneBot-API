import { 
  IsString, 
  IsOptional, 
  IsBoolean, 
  IsObject, 
  IsIn,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsNumber,
  Min,
  Max,
  ValidateNested
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { LlmProvider } from '../../core/constants';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LlmConfigDto {
  @ApiPropertyOptional({ description: 'Máximo de tokens por respuesta', default: 4096, minimum: 1, maximum: 128000 })
  @IsOptional()
  @IsNumber({}, { message: 'maxTokens debe ser un número' })
  @Min(1, { message: 'maxTokens debe ser mayor a 0' })
  @Max(128000, { message: 'maxTokens no puede superar 128,000' })
  @Transform(({ value }) => value ? Number(value) : 4096)
  maxTokens?: number = 4096;

  @ApiPropertyOptional({ description: 'Temperatura de muestreo', default: 0.7, minimum: 0, maximum: 2 })
  @IsOptional()
  @IsNumber({}, { message: 'temperature debe ser un número' })
  @Min(0, { message: 'temperature debe ser mayor o igual a 0' })
  @Max(2, { message: 'temperature debe ser menor o igual a 2' })
  @Transform(({ value }) => value ? Number(value) : 0.7)
  temperature?: number = 0.7;

  @ApiPropertyOptional({ description: 'Top P (nucleus sampling)', default: 1, minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber({}, { message: 'topP debe ser un número' })
  @Min(0, { message: 'topP debe ser mayor a 0' })
  @Max(1, { message: 'topP debe ser menor o igual a 1' })
  @Transform(({ value }) => value ? Number(value) : 1)
  topP?: number = 1;

  @ApiPropertyOptional({ description: 'Top K', minimum: 1 })
  @IsOptional()
  @IsNumber({}, { message: 'topK debe ser un número' })
  @Min(1, { message: 'topK debe ser mayor a 0' })
  topK?: number;

  @ApiPropertyOptional({ description: 'Penalización por presencia', default: 0, minimum: -2, maximum: 2 })
  @IsOptional()
  @IsNumber({}, { message: 'presencePenalty debe ser un número' })
  @Min(-2, { message: 'presencePenalty debe ser mayor o igual a -2' })
  @Max(2, { message: 'presencePenalty debe ser menor o igual a 2' })
  @Transform(({ value }) => value ? Number(value) : 0)
  presencePenalty?: number = 0;

  @ApiPropertyOptional({ description: 'Penalización por frecuencia', default: 0, minimum: -2, maximum: 2 })
  @IsOptional()
  @IsNumber({}, { message: 'frequencyPenalty debe ser un número' })
  @Min(-2, { message: 'frequencyPenalty debe ser mayor o igual a -2' })
  @Max(2, { message: 'frequencyPenalty debe ser menor o igual a 2' })
  @Transform(({ value }) => value ? Number(value) : 0)
  frequencyPenalty?: number = 0;

  @ApiPropertyOptional({ description: 'System prompt por defecto', maxLength: 2000, example: 'Eres un asistente útil y amigable.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'systemPrompt no puede superar los 2000 caracteres' })
  @Transform(({ value }) => value?.trim())
  systemPrompt?: string = 'Eres un asistente útil y amigable.';

  // Permitir propiedades adicionales
  [key: string]: any;
}

export class CreateLlmProfileDto {
  @ApiProperty({ description: 'Nombre del perfil LLM', example: 'OpenAI GPT‑4 Turbo - Producción' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  name: string;

  @ApiPropertyOptional({ description: 'Descripción del perfil', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La descripción no puede superar los 500 caracteres' })
  @Transform(({ value }) => value?.trim())
  description?: string = '';

  @ApiProperty({ description: 'Proveedor del LLM', enum: ['openai', 'anthropic', 'google', 'gemini'] })
  @IsIn(['openai', 'anthropic', 'google', 'gemini'], { message: 'Provider debe ser openai, anthropic, google o gemini' })
  provider: LlmProvider;

  @ApiProperty({ description: 'Modelo a utilizar', example: 'gpt-4o-mini' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1, { message: 'El modelo no puede estar vacío' })
  @MaxLength(100, { message: 'El modelo no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  model: string;

  @ApiPropertyOptional({ description: 'API Key para el proveedor (si aplica)', minLength: 10, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'La API key debe tener al menos 10 caracteres' })
  @MaxLength(200, { message: 'La API key no puede superar los 200 caracteres' })
  apiKey?: string;

  @ApiProperty({ description: 'Configuración avanzada del modelo', type: LlmConfigDto })
  @IsObject()
  @ValidateNested()
  @Type(() => LlmConfigDto)
  config: LlmConfigDto;

  @ApiPropertyOptional({ description: 'Si el perfil está activo', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true;
  })
  isActive?: boolean = true;
}