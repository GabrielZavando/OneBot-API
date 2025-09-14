import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VectorstoreProvider, EmbedRequest, QueryRequest, VectorstoreCallOptions } from './vectorstore.types';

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

  // Hacer público para que otros servicios (p. ej., ChatbotsService) puedan solicitar creación
  public async ensureCollection(collectionName?: string, vectorSize?: number) {
    this.ensureClient();
    const name = collectionName ?? this.collection;
    const size = vectorSize ?? this.vectorSize;
    try {
      await this.client.getCollection(name);
    } catch (e) {
      // Create collection if missing
      await this.client.createCollection(name, {
        vectors: { size, distance: 'Cosine' },
      });
    }
  }

  async upsert(items: EmbedRequest[], opts?: VectorstoreCallOptions): Promise<{ upserted: number }> {
    this.logger.debug('=== INICIO upsert Qdrant ===');
    this.logger.debug(`Items count: ${items.length}`);
    this.logger.debug(`Options: ${JSON.stringify(opts)}`);
    
    await this.ensureCollection(opts?.collection, opts?.vectorSize);

    // Validación de tamaño de vector
    for (const it of items) {
      const expected = opts?.vectorSize ?? this.vectorSize;
      if (!Array.isArray(it.vector) || it.vector.length !== expected) {
        this.logger.error(`Vector size mismatch: expected ${expected}, got ${it.vector?.length ?? 'unknown'} (id=${it.id})`);
        throw new Error(`Vector size mismatch: expected ${expected}, got ${it.vector?.length ?? 'unknown'} (id=${it.id})`);
      }
    }

    const points = items.map((it) => ({
      id: it.id,
      vector: it.vector,
      payload: it.payload ?? {},
    }));

    this.logger.debug(`Points mapped: ${points.length}`);
    this.logger.debug(`First point sample: ${JSON.stringify({
      id: points[0]?.id,
      vectorLength: points[0]?.vector?.length,
      payloadKeys: Object.keys(points[0]?.payload || {})
    })}`);

    const collection = opts?.collection ?? this.collection;
    this.logger.debug(`Target collection: ${collection}`);

    try {
      const res = await this.client.upsert(collection, {
        wait: true,
        points,
      });
      
      this.logger.debug(`Qdrant response: ${JSON.stringify(res)}`);
      const upserted = points.length;
      this.logger.debug(`Upserted ${upserted} vectors into ${collection}`);
      return { upserted };
    } catch (error) {
      this.logger.error(`Error al hacer upsert en Qdrant: ${error.message}`);
      this.logger.error(`Error details: ${JSON.stringify(error)}`);
      throw error;
    }
  }

  async query(req: QueryRequest, opts?: VectorstoreCallOptions): Promise<{ matches: Array<{ id: string; score: number; payload?: any }> }> {
    await this.ensureCollection(opts?.collection, opts?.vectorSize);

    const limit = req.topK ?? 5;
    const collection = opts?.collection ?? this.collection;
    const searchRes = await this.client.search(collection, {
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
