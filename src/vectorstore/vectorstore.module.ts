import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { VectorstoreService } from './vectorstore.service';
import { VECTORSTORE_PROVIDER } from './vectorstore.tokens';
import { QdrantVectorstoreProvider } from './providers/qdrant.provider';
import { VectorstoreController } from './vectorstore.controller';
import { EmbeddingsModule } from '../embeddings/embeddings.module';

@Module({
  imports: [ConfigModule, EmbeddingsModule],
  controllers: [VectorstoreController],
  providers: [
    VectorstoreService,
    {
      provide: VECTORSTORE_PROVIDER,
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('ai.embeddingsProvider');
        if (provider === 'none') {
          return null;
        }
        // For now, only Qdrant vectorstore is wired; embeddingsProvider flag toggles usage
        return new QdrantVectorstoreProvider(config);
      },
      inject: [ConfigService],
    },
  ],
  exports: [VectorstoreService],
})
export class VectorstoreModule {}
