import { Inject, Injectable, Optional } from '@nestjs/common';
import { VECTORSTORE_PROVIDER } from './vectorstore.tokens';
import { VectorstoreProvider, VectorstoreCallOptions } from './providers/vectorstore.types';
import { UpsertEmbeddingsDto, QueryEmbeddingsDto } from './dto/vectorstore.dto';

@Injectable()
export class VectorstoreService {
  constructor(
    @Optional()
    @Inject(VECTORSTORE_PROVIDER)
    private readonly provider?: VectorstoreProvider | null,
  ) {}

  async upsert(dto: UpsertEmbeddingsDto, opts?: VectorstoreCallOptions) {
    if (!this.provider) {
      return { upserted: 0, disabled: true };
    }
    return this.provider.upsert(dto.items, opts);
  }

  async query(dto: QueryEmbeddingsDto, opts?: VectorstoreCallOptions) {
    if (!this.provider) {
      return { matches: [], disabled: true };
    }
    return this.provider.query({ vector: dto.vector, topK: dto.topK, filter: dto.filter }, opts);
  }

  async ensureCollection(collectionName?: string, vectorSize?: number): Promise<void> {
    if (!this.provider) {
      throw new Error('Vectorstore provider no configurado (embeddingsProvider=none)');
    }

    const anyProv = this.provider as any;
    if (typeof anyProv.ensureCollection === 'function') {
      await anyProv.ensureCollection(collectionName, vectorSize);
      return;
    }

    throw new Error('El proveedor de vectorstore no soporta ensureCollection; actualice el provider.');
  }
}
