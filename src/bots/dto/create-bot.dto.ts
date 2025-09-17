import { IsString, IsOptional, IsBoolean, IsObject, IsUUID } from 'class-validator';
import { LlmProvider, VectorstoreProvider } from '../../core/constants';

export class CreateBotDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  ownerId: string;

  @IsOptional()
  @IsString()
  llmProfileId?: string;

  @IsOptional()
  @IsString()
  vectorstoreProfileId?: string;

  @IsOptional()
  @IsString()
  uiProfileId?: string;

  @IsOptional()
  @IsBoolean()
  useVectorstore?: boolean = false;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;
}