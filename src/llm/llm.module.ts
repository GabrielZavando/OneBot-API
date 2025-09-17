import { Module } from '@nestjs/common';
import { LlmService } from './llm.service';
import { LlmController } from './llm.controller';
import { OpenAiProvider } from './providers/openai.provider';
import { CoreModule } from '../core/core.module';
import { AuthModule } from '../auth/auth.module';
import { ConfigModule } from '@nestjs/config';

/**
 * LLM Module - Módulo de Large Language Models
 * 
 * Responsabilidades:
 * - LlmService de alto nivel para orquestar providers
 * - Providers específicos por vendor (OpenAI, Anthropic, Google)
 * - Soporte para streaming
 * - Métricas y conteo de tokens
 * - Configuración por perfiles
 */
@Module({
  imports: [
    CoreModule,
    AuthModule,
    ConfigModule,
  ],
  providers: [
    LlmService,
    OpenAiProvider,
  ],
  controllers: [LlmController],
  exports: [
    LlmService,
    OpenAiProvider,
  ],
})
export class LlmModule {}
