import { registerAs } from '@nestjs/config';

export default registerAs('ai', () => ({
  llmProvider: process.env.LLM_PROVIDER ?? 'echo', // echo | openai | vertex (futuro)
  embeddingsProvider: process.env.EMBEDDINGS_PROVIDER ?? 'none', // none | openai | vertex (futuro)
  qdrant: {
    url: process.env.QDRANT_URL ?? 'http://localhost:6333',
    apiKey: process.env.QDRANT_API_KEY ?? null,
    collection: process.env.QDRANT_COLLECTION ?? 'documents',
    vectorSize: parseInt(process.env.QDRANT_VECTOR_SIZE ?? '32', 10),
  },
}));
