import { IsString, IsNumber, IsOptional, IsBoolean, IsIn } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * Validación de variables de entorno
 */
export class EnvironmentConfig {
  @IsString()
  NODE_ENV: string = 'development';

  @IsString()
  PORT: string = '3000';

  // Firebase
  @IsString()
  FIREBASE_PROJECT_ID: string;

  @IsString()
  FIREBASE_CLIENT_EMAIL: string;

  @IsString()
  FIREBASE_PRIVATE_KEY: string;

  // LLM Providers
  @IsOptional()
  @IsString()
  OPENAI_API_KEY?: string;

  @IsOptional()
  @IsString()
  ANTHROPIC_API_KEY?: string;

  @IsOptional()
  @IsString()
  GOOGLE_API_KEY?: string;

  // Vectorstore
  @IsOptional()
  @IsString()
  QDRANT_URL?: string;

  @IsOptional()
  @IsString()
  QDRANT_API_KEY?: string;

  // Logging
  @IsOptional()
  @IsIn(['error', 'warn', 'log', 'debug', 'verbose'])
  LOG_LEVEL?: string = 'log';

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  ENABLE_ANALYTICS?: boolean = true;

  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsNumber()
  MAX_TOKENS?: number = 4000;

  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsNumber()
  REQUEST_TIMEOUT?: number = 30000;
}