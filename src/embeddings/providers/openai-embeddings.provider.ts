import OpenAI from 'openai';
import { EmbeddingsProvider } from './embeddings.types';

export class OpenAiEmbeddingsProvider implements EmbeddingsProvider {
  private client: OpenAI;
  private model: string;
  private timeoutMs: number;
  private maxRetries: number;
  private initialBackoffMs: number;

  constructor(options: { apiKey: string; baseUrl?: string; model?: string; timeoutMs?: number; maxRetries?: number; initialBackoffMs?: number }) {
    if (!options?.apiKey) throw new Error('Falta OPENAI_API_KEY para OpenAI Embeddings');
    this.client = new OpenAI({ apiKey: options.apiKey, baseURL: options.baseUrl });
    this.model = options.model ?? 'text-embedding-3-small';
    this.timeoutMs = options.timeoutMs ?? 30000;
    this.maxRetries = options.maxRetries ?? 2;
    this.initialBackoffMs = options.initialBackoffMs ?? 500;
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

  async embed(texts: string[]): Promise<number[][]> {
    const res = await this.withRetry(() =>
      this.client.embeddings.create({ model: this.model, input: texts as any }),
    );
    return res.data.map((d: any) => d.embedding as number[]);
  }

  async embedOne(text: string): Promise<number[]> {
    const [vec] = await this.embed([text]);
    return vec;
  }
}
