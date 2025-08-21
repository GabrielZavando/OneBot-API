import { Inject, Injectable, Optional } from '@nestjs/common';
import { VECTORSTORE_PROVIDER } from './vectorstore.tokens';
import { VectorstoreProvider } from './providers/vectorstore.types';
import { UpsertEmbeddingsDto, QueryEmbeddingsDto } from './dto/vectorstore.dto';

@Injectable()
export class VectorstoreService {
  constructor(
    @Optional()
    @Inject(VECTORSTORE_PROVIDER)
    private readonly provider?: VectorstoreProvider | null,
  ) {}

  async upsert(dto: UpsertEmbeddingsDto) {
    if (!this.provider) {
      return { upserted: 0, disabled: true };
    }
    return this.provider.upsert(dto.items);
  }

  async query(dto: QueryEmbeddingsDto) {
    if (!this.provider) {
      return { matches: [], disabled: true };
    }
    return this.provider.query({ vector: dto.vector, topK: dto.topK, filter: dto.filter });
  }
}
