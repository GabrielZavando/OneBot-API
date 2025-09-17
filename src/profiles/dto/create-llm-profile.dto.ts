import { IsString, IsOptional, IsBoolean, IsObject, IsIn } from 'class-validator';
import { LlmProvider, VectorstoreProvider, WidgetTheme } from '../../core/constants';

export class CreateLlmProfileDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsIn(['openai', 'anthropic', 'google', 'gemini'])
  provider: LlmProvider;

  @IsString()
  model: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsObject()
  config: {
    maxTokens?: number;
    temperature?: number;
    topP?: number;
    topK?: number;
    presencePenalty?: number;
    frequencyPenalty?: number;
    systemPrompt?: string;
    [key: string]: any;
  };

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}