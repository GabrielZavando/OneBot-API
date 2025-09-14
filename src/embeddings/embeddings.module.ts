import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EmbeddingsService } from './embeddings.service';
import { EMBEDDINGS_PROVIDER } from './embeddings.tokens';
import { OpenAiEmbeddingsProvider } from './providers/openai-embeddings.provider';

@Module({
  imports: [ConfigModule],
  providers: [
    EmbeddingsService,
    {
      provide: EMBEDDINGS_PROVIDER,
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('ai.embeddingsProvider');
        if (provider === 'openai') {
          const apiKey = config.get<string>('ai.openai.apiKey');
          const baseUrl = config.get<string>('ai.openai.baseUrl');
          const model = config.get<string>('ai.embeddings.openai.model');
          const timeoutMs = config.get<number>('ai.embeddings.openai.timeoutMs');
          const maxRetries = config.get<number>('ai.embeddings.openai.maxRetries');
          const initialBackoffMs = config.get<number>('ai.embeddings.openai.initialBackoffMs');
          return new OpenAiEmbeddingsProvider({
            apiKey: apiKey as string,
            baseUrl: baseUrl || undefined,
            model: model || undefined,
            timeoutMs: timeoutMs || undefined,
            maxRetries: maxRetries || undefined,
            initialBackoffMs: initialBackoffMs || undefined,
          });
        }
        return null; // embeddings deshabilitados
      },
      inject: [ConfigService],
    },
  ],
  exports: [EmbeddingsService, EMBEDDINGS_PROVIDER],
})
export class EmbeddingsModule {}
