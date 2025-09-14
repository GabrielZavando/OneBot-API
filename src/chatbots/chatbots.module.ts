import { Module } from '@nestjs/common';
import { ChatbotsService } from './chatbots.service';
import { ChatbotsController } from './chatbots.controller';
import { VectorstoreModule } from '../vectorstore/vectorstore.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';

@Module({
  imports: [VectorstoreModule, EmbeddingsModule],
  providers: [ChatbotsService],
  controllers: [ChatbotsController],
  exports: [ChatbotsService],
})
export class ChatbotsModule {}
