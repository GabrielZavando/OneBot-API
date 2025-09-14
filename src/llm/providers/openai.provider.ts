import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { LlmProvider, LlmResponse, LlmStreamChunk, LlmGenerationOptions } from './llm.types';

@Injectable()
export class OpenAiLlmProvider implements LlmProvider {
  private client: OpenAI;
  private defaultModel: string;
  private timeoutMs: number;
  private maxRetries: number;
  private initialBackoffMs: number;

  constructor(options: { apiKey: string; baseUrl?: string; model?: string; timeoutMs?: number; maxRetries?: number; initialBackoffMs?: number }) {
    if (!options?.apiKey) {
      throw new Error('Falta OPENAI_API_KEY para OpenAI LLM provider');
    }
    this.client = new OpenAI({ apiKey: options.apiKey, baseURL: options.baseUrl });
    this.defaultModel = options.model ?? 'gpt-4o-mini';
    this.timeoutMs = options.timeoutMs ?? 30000;
    this.maxRetries = options.maxRetries ?? 2;
    this.initialBackoffMs = options.initialBackoffMs ?? 500;
  }

  private mapUsage(u?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }) {
    if (!u) return undefined;
    return {
      promptTokens: u.prompt_tokens,
      completionTokens: u.completion_tokens,
      totalTokens: u.total_tokens,
    };
  }

  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    let attempt = 0;
    let backoff = this.initialBackoffMs;
    let lastErr: any;
    while (attempt <= this.maxRetries) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);
        const result = await fn();
        clearTimeout(timer);
        return result;
      } catch (err: any) {
        lastErr = err;
        const status = err?.status ?? err?.response?.status;
        const retriable = status === 429 || (status >= 500 && status < 600) || err?.name === 'AbortError';
        if (!retriable || attempt === this.maxRetries) break;
        await new Promise(r => setTimeout(r, backoff));
        backoff *= 2;
        attempt++;
      }
    }
    throw lastErr;
  }

  async generate(prompt: string, options?: LlmGenerationOptions): Promise<LlmResponse> {
    const model = options?.model ?? this.defaultModel;
    const temperature = options?.temperature;
    const top_p = options?.topP;
    const max_tokens = options?.maxTokens;

    const res = await this.withRetry(() =>
      this.client.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature,
        top_p,
        max_tokens,
      }),
    );

    const text = res.choices?.[0]?.message?.content ?? '';
    return {
      text,
      usage: this.mapUsage(res.usage as any),
      raw: res,
    };
  }

  async *generateStream(prompt: string, options?: LlmGenerationOptions): AsyncIterable<LlmStreamChunk> {
    const model = options?.model ?? this.defaultModel;
    const temperature = options?.temperature;
    const top_p = options?.topP;
    const max_tokens = options?.maxTokens;

  const stream = await this.withRetry(() => this.client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      top_p,
      max_tokens,
      stream: true,
      stream_options: { include_usage: true } as any,
  }));

    let usage:
      | { promptTokens?: number | undefined; completionTokens?: number | undefined; totalTokens?: number | undefined }
      | undefined;

    for await (const chunk of stream) {
      if ((chunk as any).usage) {
        usage = this.mapUsage((chunk as any).usage);
      }
      const deltaPart = chunk.choices?.[0]?.delta?.content ?? '';
      if (deltaPart) {
        yield { delta: deltaPart, done: false };
      }
    }

    // Emitir chunk final con usage
    yield { delta: '', done: true, usage };
  }
}
