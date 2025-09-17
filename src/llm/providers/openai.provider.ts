import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '../../core/utils/logger.service';
import { TokenCounterService } from '../../core/utils/token-counter.service';
import { LLM_PROVIDERS } from '../../core/constants';
import {
  LlmProviderInterface,
  LlmConfig,
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatCompletionChunk,
} from '../interfaces/llm.interface';

/**
 * OpenAI Provider - Implementación para OpenAI GPT
 */
@Injectable()
export class OpenAiProvider implements LlmProviderInterface {
  readonly provider = LLM_PROVIDERS.OPENAI;
  private readonly apiKey: string;
  private readonly baseUrl = 'https://api.openai.com/v1';

  constructor(
    private readonly configService: ConfigService,
    private readonly loggerService: LoggerService,
    private readonly tokenCounter: TokenCounterService,
  ) {
    this.apiKey = this.configService.get('OPENAI_API_KEY') || '';
  }

  async chatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    try {
      const apiKey = request.config.apiKey || this.apiKey;
      
      if (!apiKey) {
        throw new Error('OpenAI API key not configured');
      }

      const payload = this.buildOpenAiPayload(request);
      
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenAI API error: ${response.status} - ${error}`);
      }

      const data = await response.json();
      
      const result: ChatCompletionResponse = {
        id: data.id,
        content: data.choices[0]?.message?.content || '',
        model: data.model,
        usage: {
          promptTokens: data.usage?.prompt_tokens || 0,
          completionTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
        finishReason: data.choices[0]?.finish_reason || 'stop',
        timestamp: new Date().toISOString(),
      };

      this.loggerService.llm('Chat completion', {
        provider: this.provider,
        model: request.config.model,
        tokens: result.usage.totalTokens,
      });

      return result;
    } catch (error) {
      this.loggerService.error('OpenAI chat completion failed', error.stack, 'OpenAiProvider');
      throw error;
    }
  }

  async *chatCompletionStream(request: ChatCompletionRequest): AsyncIterable<ChatCompletionChunk> {
    try {
      const apiKey = request.config.apiKey || this.apiKey;
      
      if (!apiKey) {
        throw new Error('OpenAI API key not configured');
      }

      const payload = {
        ...this.buildOpenAiPayload(request),
        stream: true,
      };
      
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenAI API error: ${response.status} - ${error}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response body is not readable');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                return;
              }
              
              try {
                const parsed = JSON.parse(data);
                const chunk: ChatCompletionChunk = {
                  id: parsed.id,
                  content: parsed.choices[0]?.delta?.content || '',
                  finishReason: parsed.choices[0]?.finish_reason,
                  usage: parsed.usage ? {
                    promptTokens: parsed.usage.prompt_tokens,
                    completionTokens: parsed.usage.completion_tokens,
                    totalTokens: parsed.usage.total_tokens,
                  } : undefined,
                };
                
                yield chunk;
              } catch (parseError) {
                // Ignorar errores de parsing de chunks individuales
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      this.loggerService.error('OpenAI streaming failed', error.stack, 'OpenAiProvider');
      throw error;
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const apiKey = this.apiKey;
      if (!apiKey) return false;

      // Hacer una request simple para verificar conectividad
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  validateConfig(config: LlmConfig): boolean {
    return !!(
      config.provider === this.provider &&
      config.model &&
      (config.apiKey || this.apiKey)
    );
  }

  private buildOpenAiPayload(request: ChatCompletionRequest) {
    return {
      model: request.config.model,
      messages: request.messages,
      max_tokens: request.config.maxTokens || 4000,
      temperature: request.config.temperature ?? 0.7,
      top_p: request.config.topP,
      presence_penalty: request.config.presencePenalty,
      frequency_penalty: request.config.frequencyPenalty,
    };
  }
}