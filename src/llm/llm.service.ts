import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LlmProvider } from './providers/llm.types';
import { EchoLlmProvider } from './providers/echo.provider';

@Injectable()
export class LlmService {
  private provider: LlmProvider;

  constructor(private readonly config: ConfigService) {
    const providerName = this.config.get<string>('ai.llmProvider') ?? 'echo';
    // Por ahora solo echo; aquí se podrían añadir OpenAI/Vertex según providerName
    this.provider = new EchoLlmProvider();
  }

  async generate(prompt: string, options?: Record<string, any>) {
    return this.provider.generate(prompt, options);
  }
}
