import { Injectable } from '@nestjs/common';
import { LlmProvider, LlmResponse } from './llm.types';

@Injectable()
export class EchoLlmProvider implements LlmProvider {
  async generate(prompt: string): Promise<LlmResponse> {
    return { text: `Echo: ${prompt}` };
  }
}
