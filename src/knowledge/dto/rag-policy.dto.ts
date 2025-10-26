import { 
  IsString, 
  IsOptional, 
  IsBoolean, 
  IsNumber,
  IsIn,
  Min,
  Max,
  ValidateNested
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RagPolicy } from '../../core/constants';

export class RagGateConfigDto {
  @ApiPropertyOptional({
    description: 'Longitud mínima de consulta para activar RAG',
    minimum: 1,
    maximum: 100,
    default: 3,
    example: 3
  })
  @IsOptional()
  @IsNumber({}, { message: 'minChars debe ser un número' })
  @Min(1, { message: 'minChars debe ser mayor a 0' })
  @Max(100, { message: 'minChars no puede superar 100' })
  @Transform(({ value }) => value ? Number(value) : 3)
  minChars?: number = 3;

  @ApiPropertyOptional({
    description: 'Habilitar detección de small talk',
    default: true,
    example: true
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true;
  })
  smallTalkDetection?: boolean = true;

  @ApiPropertyOptional({
    description: 'Score mínimo para considerar documentos relevantes',
    minimum: 0,
    maximum: 1,
    default: 0.7,
    example: 0.7
  })
  @IsOptional()
  @IsNumber({}, { message: 'minScore debe ser un número' })
  @Min(0, { message: 'minScore debe ser mayor o igual a 0' })
  @Max(1, { message: 'minScore debe ser menor o igual a 1' })
  @Transform(({ value }) => value ? Number(value) : 0.7)
  minScore?: number = 0.7;

  @ApiPropertyOptional({
    description: 'Número mínimo de documentos que deben superar el umbral',
    minimum: 1,
    maximum: 10,
    default: 2,
    example: 2
  })
  @IsOptional()
  @IsNumber({}, { message: 'thresholdCount debe ser un número' })
  @Min(1, { message: 'thresholdCount debe ser mayor a 0' })
  @Max(10, { message: 'thresholdCount no puede superar 10' })
  @Transform(({ value }) => value ? Number(value) : 2)
  thresholdCount?: number = 2;
}

export class RagPolicyConfigDto {
  @ApiProperty({
    description: 'Modo de política RAG',
    enum: ['always', 'auto', 'never'],
    example: 'auto'
  })
  @IsIn(['always', 'auto', 'never'], { 
    message: 'policy debe ser always, auto o never' 
  })
  policy: RagPolicy;

  @ApiPropertyOptional({
    description: 'Configuración de gates de control',
    type: RagGateConfigDto
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => RagGateConfigDto)
  gates?: RagGateConfigDto;

  @ApiPropertyOptional({
    description: 'Usar LLM si RAG no está disponible o falla',
    default: true,
    example: true
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true;
  })
  fallbackToLlm?: boolean = true;

  // Campos legacy para compatibilidad hacia atrás
  @ApiPropertyOptional({
    description: 'Longitud mínima de consulta (legacy, usar gates.minChars)',
    deprecated: true
  })
  @IsOptional()
  @IsNumber({}, { message: 'minQueryLength debe ser un número' })
  @Min(1, { message: 'minQueryLength debe ser mayor a 0' })
  minQueryLength?: number;

  @ApiPropertyOptional({
    description: 'Detección de small talk (legacy, usar gates.smallTalkDetection)',
    deprecated: true
  })
  @IsOptional()
  @IsBoolean()
  smallTalkDetection?: boolean;
}

export class UpdateRagPolicyConfigDto {
  @ApiPropertyOptional({
    description: 'Modo de política RAG',
    enum: ['always', 'auto', 'never'],
    example: 'auto'
  })
  @IsOptional()
  @IsIn(['always', 'auto', 'never'], { 
    message: 'policy debe ser always, auto o never' 
  })
  policy?: RagPolicy;

  @ApiPropertyOptional({
    description: 'Configuración de gates de control',
    type: RagGateConfigDto
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => RagGateConfigDto)
  gates?: RagGateConfigDto;

  @ApiPropertyOptional({
    description: 'Usar LLM si RAG no está disponible o falla',
    example: true
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  fallbackToLlm?: boolean;
}