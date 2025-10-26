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
  IsUrl,
  ValidateNested
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { VectorstoreProvider } from '../../core/constants';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VectorstoreConfigDto {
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

  @ApiPropertyOptional({ description: 'Nombre de la colección', default: 'default_collection' })
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'collectionName no puede estar vacío' })
  @MaxLength(100, { message: 'collectionName no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  collectionName?: string = 'default_collection';

  @ApiPropertyOptional({ description: 'Dimensiones del embedding', default: 1536, minimum: 1, maximum: 3072 })
  @IsOptional()
  @IsNumber({}, { message: 'dimensions debe ser un número' })
  @Min(1, { message: 'dimensions debe ser mayor a 0' })
  @Max(3072, { message: 'dimensions no puede superar 3072' })
  @Transform(({ value }) => value ? Number(value) : 1536)
  dimensions?: number = 1536;

  @ApiPropertyOptional({ description: 'Métrica de similitud', enum: ['cosine', 'euclidean', 'dot'], default: 'cosine' })
  @IsOptional()
  @IsIn(['cosine', 'euclidean', 'dot'], { message: 'metric debe ser cosine, euclidean o dot' })
  metric?: 'cosine' | 'euclidean' | 'dot' = 'cosine';

  @ApiPropertyOptional({ description: 'Top K por defecto', default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsNumber({}, { message: 'topK debe ser un número' })
  @Min(1, { message: 'topK debe ser mayor a 0' })
  @Max(100, { message: 'topK no puede superar 100' })
  @Transform(({ value }) => value ? Number(value) : 10)
  topK?: number = 10;

  @ApiPropertyOptional({ description: 'Umbral de score por defecto', default: 0.7, minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber({}, { message: 'scoreThreshold debe ser un número' })
  @Min(0, { message: 'scoreThreshold debe ser mayor o igual a 0' })
  @Max(1, { message: 'scoreThreshold debe ser menor o igual a 1' })
  @Transform(({ value }) => value ? Number(value) : 0.7)
  scoreThreshold?: number = 0.7;

  // Permitir propiedades adicionales
  [key: string]: any;
}

export class CreateVectorstoreProfileDto {
  @ApiProperty({ description: 'Nombre del perfil de vectorstore', example: 'Qdrant - Producción' })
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

  @ApiProperty({ description: 'Proveedor del vectorstore', enum: ['qdrant', 'pinecone', 'weaviate'] })
  @IsIn(['qdrant', 'pinecone', 'weaviate'], { message: 'Provider debe ser qdrant, pinecone o weaviate' })
  provider: VectorstoreProvider;

  @ApiProperty({ description: 'Configuración del vectorstore', type: VectorstoreConfigDto })
  @IsObject()
  @ValidateNested()
  @Type(() => VectorstoreConfigDto)
  config: VectorstoreConfigDto;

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