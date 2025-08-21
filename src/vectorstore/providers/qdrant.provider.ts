import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VectorstoreProvider, EmbedRequest, QueryRequest } from './vectorstore.types';

// Lazy import to avoid hard dep if not used
let QdrantClient: any;

@Injectable()
export class QdrantVectorstoreProvider implements VectorstoreProvider {
  private readonly logger = new Logger(QdrantVectorstoreProvider.name);
  private client: any;
  private collection: string;
  private vectorSize: number;

  constructor(private readonly config: ConfigService) {
    const { url, apiKey, collection, vectorSize } = this.config.get('ai.qdrant');
    this.collection = collection;
    this.vectorSize = vectorSize;

    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      QdrantClient = require('@qdrant/js-client-rest').QdrantClient;
    } catch (e) {
      this.logger.warn('Qdrant client not installed. Install @qdrant/js-client-rest to enable vectorstore.');
    }

    if (QdrantClient) {
      this.client = new QdrantClient({ url, apiKey });
    }
  }

  private ensureClient() {
    if (!this.client) {
      throw new Error('Qdrant client not available. Please install @qdrant/js-client-rest and configure QDRANT_URL.');
    }
  }

  private async ensureCollection() {
    this.ensureClient();
    try {
      await this.client.getCollection(this.collection);
    } catch (e) {
      // Create collection if missing
      await this.client.createCollection(this.collection, {
        vectors: { size: this.vectorSize, distance: 'Cosine' },
      });
    }
  }

  async upsert(items: EmbedRequest[]): Promise<{ upserted: number }> {
    await this.ensureCollection();

    const points = items.map((it) => ({
      id: it.id,
      vector: it.vector,
      payload: it.payload ?? {},
    }));

    const res = await this.client.upsert(this.collection, {
      wait: true,
      points,
    });

    const upserted = points.length;
    this.logger.debug(`Upserted ${upserted} vectors into ${this.collection}`);
    return { upserted };
  }

  async query(req: QueryRequest): Promise<{ matches: Array<{ id: string; score: number; payload?: any }> }> {
    await this.ensureCollection();

    const limit = req.topK ?? 5;
    const searchRes = await this.client.search(this.collection, {
      vector: req.vector,
      limit,
      filter: req.filter ? { must: Object.entries(req.filter).map(([key, value]) => ({ key, match: { value } })) } : undefined,
      with_payload: true,
      with_vectors: false,
    });

    const matches = (searchRes ?? []).map((p: any) => ({ id: String(p.id), score: p.score, payload: p.payload }));
    return { matches };
  }
}
