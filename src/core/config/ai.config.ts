import { registerAs } from '@nestjs/config';

export default registerAs('ai', () => ({
  llmProvider: process.env.LLM_PROVIDER ?? 'echo', // echo | openai | vertex (futuro)
  embeddingsProvider: process.env.EMBEDDINGS_PROVIDER ?? 'none', // none | openai | vertex (futuro)
  openai: {
    apiKey: process.env.OPENAI_API_KEY ?? null,
    model: process.env.AI_OPENAI_MODEL ?? 'gpt-4o-mini',
    baseUrl: process.env.OPENAI_BASE_URL ?? undefined,
    timeoutMs: parseInt(process.env.OPENAI_TIMEOUT_MS ?? '30000', 10),
    maxRetries: parseInt(process.env.OPENAI_MAX_RETRIES ?? '2', 10),
    initialBackoffMs: parseInt(process.env.OPENAI_INITIAL_BACKOFF_MS ?? '500', 10),
  },
  embeddings: {
    openai: {
      model: process.env.AI_OPENAI_EMBEDDINGS_MODEL ?? 'text-embedding-3-small',
      // reusar timeout/retries generales de openai si no se especifican
      timeoutMs: parseInt(process.env.OPENAI_EMBEDDINGS_TIMEOUT_MS ?? process.env.OPENAI_TIMEOUT_MS ?? '30000', 10),
      maxRetries: parseInt(process.env.OPENAI_EMBEDDINGS_MAX_RETRIES ?? process.env.OPENAI_MAX_RETRIES ?? '2', 10),
      initialBackoffMs: parseInt(process.env.OPENAI_EMBEDDINGS_INITIAL_BACKOFF_MS ?? process.env.OPENAI_INITIAL_BACKOFF_MS ?? '500', 10),
    },
  },
  qdrant: {
    url: process.env.QDRANT_URL ?? 'http://localhost:6333',
    apiKey: process.env.QDRANT_API_KEY ?? null,
    collection: process.env.QDRANT_COLLECTION ?? 'documents',
    vectorSize: parseInt(process.env.QDRANT_VECTOR_SIZE ?? '1536', 10),
  },
}));
