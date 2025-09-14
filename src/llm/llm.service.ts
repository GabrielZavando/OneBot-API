import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LlmProvider, LlmGenerationOptions } from './providers/llm.types';
import { EchoLlmProvider } from './providers/echo.provider';
import { OpenAiLlmProvider } from './providers/openai.provider';

@Injectable()
export class LlmService {
  private provider: LlmProvider;

  constructor(private readonly config: ConfigService) {
    const providerName = this.config.get<string>('ai.llmProvider') ?? 'echo';
    if (providerName === 'openai') {
      const apiKey = this.config.get<string>('ai.openai.apiKey');
      const baseUrl = this.config.get<string>('ai.openai.baseUrl');
      const model = this.config.get<string>('ai.openai.model');
      const timeoutMs = this.config.get<number>('ai.openai.timeoutMs');
      const maxRetries = this.config.get<number>('ai.openai.maxRetries');
      const initialBackoffMs = this.config.get<number>('ai.openai.initialBackoffMs');
      this.provider = new OpenAiLlmProvider({
        apiKey: apiKey as string,
        baseUrl: baseUrl || undefined,
        model: model || undefined,
        timeoutMs: timeoutMs || undefined,
        maxRetries: maxRetries || undefined,
        initialBackoffMs: initialBackoffMs || undefined,
      });
    } else {
      this.provider = new EchoLlmProvider();
    }
  }

  async generate(prompt: string, options?: LlmGenerationOptions) {
    return this.provider.generate(prompt, options);
  }

  async* generateStream(prompt: string, options?: LlmGenerationOptions) {
    if (!this.provider.generateStream) {
      throw new Error('El proveedor LLM actual no soporta streaming');
    }
    
    yield* this.provider.generateStream(prompt, options);
  }

  supportsStreaming(): boolean {
    return typeof this.provider.generateStream === 'function';
  }
}
