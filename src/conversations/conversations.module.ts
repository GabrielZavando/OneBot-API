import { Module } from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { ConversationsController } from './conversations.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { LlmModule } from '../llm/llm.module';
import { VectorstoreModule } from '../vectorstore/vectorstore.module';
import { ChatbotsModule } from '../chatbots/chatbots.module';

@Module({
  imports: [FirebaseModule, LlmModule, VectorstoreModule, ChatbotsModule],
  providers: [ConversationsService],
  controllers: [ConversationsController],
})
export class ConversationsModule {}
