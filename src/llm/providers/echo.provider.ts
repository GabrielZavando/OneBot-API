import { Injectable } from '@nestjs/common';
import { LlmProvider, LlmResponse, LlmStreamChunk, LlmGenerationOptions } from './llm.types';

@Injectable()
export class EchoLlmProvider implements LlmProvider {
  async generate(prompt: string, options?: LlmGenerationOptions): Promise<LlmResponse> {
    const response = `Echo: ${prompt}`;
    return { 
      text: response,
      usage: {
        promptTokens: prompt.length / 4,
        completionTokens: response.length / 4,
        totalTokens: (prompt.length + response.length) / 4
      }
    };
  }

  async* generateStream(prompt: string, options?: LlmGenerationOptions): AsyncIterable<LlmStreamChunk> {
    const response = `Echo: ${prompt}`;
    const words = response.split(' ');
    
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const isLast = i === words.length - 1;
      
      // Simular delay de streaming
      await new Promise(resolve => setTimeout(resolve, 100));
      
      yield {
        delta: word + (isLast ? '' : ' '),
        done: isLast,
        usage: isLast ? {
          promptTokens: prompt.length / 4,
          completionTokens: response.length / 4,
          totalTokens: (prompt.length + response.length) / 4
        } : undefined
      };
    }
  }
}
