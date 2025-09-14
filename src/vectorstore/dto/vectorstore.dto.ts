import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsNumber, IsObject, IsOptional, IsString, ValidateNested, ArrayNotEmpty, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class EmbedItemDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty({ type: [Number] })
  @IsArray()
  @ArrayNotEmpty()
  @IsNumber({}, { each: true })
  vector: number[];

  @ApiProperty({ required: false, type: Object })
  @IsOptional()
  @IsObject()
  payload?: Record<string, any>;
}

export class UpsertEmbeddingsDto {
  @ApiProperty({ type: [EmbedItemDto] })
  @ValidateNested({ each: true })
  @Type(() => EmbedItemDto)
  @ArrayNotEmpty()
  items: EmbedItemDto[];
}

export class UpsertTextItemDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty()
  @IsString()
  text: string;

  @ApiProperty({ required: false, type: Object })
  @IsOptional()
  @IsObject()
  payload?: Record<string, any>;
}

export class UpsertTextsDto {
  @ApiProperty({ type: [UpsertTextItemDto] })
  @ValidateNested({ each: true })
  @Type(() => UpsertTextItemDto)
  @ArrayNotEmpty()
  items: UpsertTextItemDto[];

  @ApiProperty({ required: false, description: 'Modelo de embeddings a usar (opcional)' })
  @IsOptional()
  @IsString()
  model?: string;
}

export class QueryEmbeddingsDto {
  @ApiProperty({ type: [Number] })
  @IsArray()
  @ArrayNotEmpty()
  @IsNumber({}, { each: true })
  vector: number[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  topK?: number;

  @ApiProperty({ required: false, type: Object })
  @IsOptional()
  @IsObject()
  filter?: Record<string, any>;
}
