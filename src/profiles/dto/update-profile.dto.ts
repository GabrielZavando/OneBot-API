import { 
  IsString, 
  IsOptional, 
  IsBoolean, 
  IsObject,
  IsNumber,
  IsUrl,
  MinLength,
  MaxLength,
  IsIn,
  Min,
  Max,
  ValidateNested
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { LlmProvider, VectorstoreProvider, WidgetTheme } from '../../core/constants';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateLlmProfileDto {
  @ApiPropertyOptional({ description: 'Nombre del perfil LLM' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @ApiPropertyOptional({ description: 'Descripción del perfil' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La descripción no puede superar los 500 caracteres' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @ApiPropertyOptional({ description: 'Proveedor', enum: ['openai', 'anthropic', 'google', 'gemini'] })
  @IsOptional()
  @IsIn(['openai', 'anthropic', 'google', 'gemini'], { message: 'Provider debe ser openai, anthropic, google o gemini' })
  provider?: LlmProvider;

  @ApiPropertyOptional({ description: 'Modelo' })
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'El modelo no puede estar vacío' })
  @MaxLength(100, { message: 'El modelo no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  model?: string;

  @ApiPropertyOptional({ description: 'API key' })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'La API key debe tener al menos 10 caracteres' })
  @MaxLength(200, { message: 'La API key no puede superar los 200 caracteres' })
  apiKey?: string;

  @ApiPropertyOptional({ description: 'Configuración avanzada', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => Object)
  config?: any;

  @ApiPropertyOptional({ description: 'Activo' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;
}

export class UpdateVectorstoreProfileDto {
  @ApiPropertyOptional({ description: 'Nombre del perfil Vectorstore' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @ApiPropertyOptional({ description: 'Descripción del perfil' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La descripción no puede superar los 500 caracteres' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @ApiPropertyOptional({ description: 'Proveedor', enum: ['qdrant', 'pinecone', 'weaviate'] })
  @IsOptional()
  @IsIn(['qdrant', 'pinecone', 'weaviate'], { message: 'Provider debe ser qdrant, pinecone o weaviate' })
  provider?: VectorstoreProvider;

  @ApiPropertyOptional({ description: 'URL del servicio de vectorstore', example: 'http://localhost:6333' })
  @IsOptional()
  @IsString()
  @IsUrl({}, { message: 'url debe ser una URL válida' })
  url?: string;

  @ApiPropertyOptional({ description: 'API Key para el servicio (si aplica)', minLength: 10, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'La API key debe tener al menos 10 caracteres' })
  @MaxLength(200, { message: 'La API key no puede superar los 200 caracteres' })
  apiKey?: string;

  @ApiPropertyOptional({ description: 'Nombre de la colección', minLength: 1, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'collectionName no puede estar vacío' })
  @MaxLength(100, { message: 'collectionName no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  collectionName?: string;

  @ApiPropertyOptional({ description: 'Dimensiones del embedding', minimum: 1, maximum: 3072 })
  @IsOptional()
  @IsNumber({}, { message: 'dimensions debe ser un número' })
  @Min(1, { message: 'dimensions debe ser mayor a 0' })
  @Max(3072, { message: 'dimensions no puede superar 3072' })
  @Transform(({ value }) => value ? Number(value) : undefined)
  dimensions?: number;

  @ApiPropertyOptional({ description: 'Métrica de similitud', enum: ['cosine', 'euclidean', 'dot'] })
  @IsOptional()
  @IsIn(['cosine', 'euclidean', 'dot'], { message: 'metric debe ser cosine, euclidean o dot' })
  metric?: 'cosine' | 'euclidean' | 'dot';

  @ApiPropertyOptional({ description: 'Top K', minimum: 1 })
  @IsOptional()
  @IsNumber({}, { message: 'topK debe ser un número' })
  @Min(1, { message: 'topK debe ser mayor a 0' })
  @Transform(({ value }) => value ? Number(value) : undefined)
  topK?: number;

  @ApiPropertyOptional({ description: 'Umbral de puntuación', minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber({}, { message: 'scoreThreshold debe ser un número' })
  @Min(0, { message: 'scoreThreshold debe ser mayor o igual a 0' })
  @Max(1, { message: 'scoreThreshold debe ser menor o igual a 1' })
  @Transform(({ value }) => value ? Number(value) : undefined)
  scoreThreshold?: number;

  @ApiPropertyOptional({ description: 'Activo' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;
}

export class UpdateUiProfileDto {
  @ApiPropertyOptional({ description: 'Nombre del perfil UI' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @ApiPropertyOptional({ description: 'Descripción del perfil' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La descripción no puede superar los 500 caracteres' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @ApiPropertyOptional({ description: 'Tema', enum: ['light', 'dark', 'auto'] })
  @IsOptional()
  @IsIn(['light', 'dark', 'auto'], { message: 'theme debe ser light, dark o auto' })
  theme?: WidgetTheme;

  @ApiPropertyOptional({ description: 'Color primario', example: '#007bff' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  primaryColor?: string;

  @ApiPropertyOptional({ description: 'Color de fondo', example: '#ffffff' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  backgroundColor?: string;

  @ApiPropertyOptional({ description: 'Familia de fuente', example: 'Arial, sans-serif' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  fontFamily?: string;

  @ApiPropertyOptional({ description: 'Radio del borde', minimum: 0, maximum: 50 })
  @IsOptional()
  @IsNumber({}, { message: 'borderRadius debe ser un número' })
  @Min(0, { message: 'borderRadius debe ser mayor o igual a 0' })
  @Max(50, { message: 'borderRadius no puede superar 50' })
  @Transform(({ value }) => value ? Number(value) : undefined)
  borderRadius?: number;

  @ApiPropertyOptional({ description: 'Posición', enum: ['bottom-right', 'bottom-left', 'top-right', 'top-left'] })
  @IsOptional()
  @IsIn(['bottom-right', 'bottom-left', 'top-right', 'top-left'], { message: 'position debe ser una posición válida' })
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

  @ApiPropertyOptional({ description: 'Tamaño', enum: ['small', 'medium', 'large'] })
  @IsOptional()
  @IsIn(['small', 'medium', 'large'], { message: 'size debe ser small, medium o large' })
  size?: 'small' | 'medium' | 'large';

  @ApiPropertyOptional({ description: 'Mensaje de bienvenida' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'welcomeMessage no puede superar los 500 caracteres' })
  @Transform(({ value }) => value?.trim())
  welcomeMessage?: string;

  @ApiPropertyOptional({ description: 'Placeholder del input' })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'placeholder no puede superar los 200 caracteres' })
  @Transform(({ value }) => value?.trim())
  placeholder?: string;

  @ApiPropertyOptional({ description: 'Habilitar animación de escritura' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  enableTyping?: boolean;

  @ApiPropertyOptional({ description: 'Habilitar sonido' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  enableSound?: boolean;

  @ApiPropertyOptional({ description: 'CSS personalizado' })
  @IsOptional()
  @IsString()
  @MaxLength(10000, { message: 'customCss no puede superar los 10000 caracteres' })
  customCss?: string;

  @ApiPropertyOptional({ description: 'Activo' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;
}