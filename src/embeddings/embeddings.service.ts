import { Inject, Injectable, Optional } from '@nestjs/common';
import { EMBEDDINGS_PROVIDER } from './embeddings.tokens';
import { EmbeddingsProvider } from './providers/embeddings.types';

@Injectable()
export class EmbeddingsService {
  constructor(
    @Optional()
    @Inject(EMBEDDINGS_PROVIDER)
    private readonly provider?: EmbeddingsProvider | null,
  ) {}

  enabled() {
    return !!this.provider;
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (!this.provider) throw new Error('Embeddings provider no configurado');
    return this.provider.embed(texts);
  }

  async embedOne(text: string): Promise<number[]> {
    if (!this.provider) throw new Error('Embeddings provider no configurado');
    return this.provider.embedOne(text);
  }
}
