import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsArray } from 'class-validator';

export class UploadDocumentDto {
  @ApiProperty({ example: 'Manual de usuario', description: 'Título del documento' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Documentación técnica del producto', description: 'Descripción del documento' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: true, description: 'Procesar documento para RAG automáticamente' })
  @IsBoolean()
  processForRAG: boolean;

  @ApiPropertyOptional({ example: ['manual', 'tecnico', 'soporte'], description: 'Tags para categorizar el documento' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class FileResponseDto {
  @ApiProperty({ example: 'file-uuid-123' })
  id: string;

  @ApiProperty({ example: 'avatar.png' })
  fileName: string;

  @ApiProperty({ example: 'https://storage.googleapis.com/...' })
  url?: string;

  @ApiPropertyOptional({ example: 1024 })
  size?: number;

  @ApiPropertyOptional({ example: 'image/png' })
  mimeType?: string;

  @ApiPropertyOptional({ example: false })
  processed?: boolean;

  @ApiPropertyOptional({ example: 15 })
  chunkCount?: number;
}
