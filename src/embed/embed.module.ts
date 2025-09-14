import { Module } from '@nestjs/common';
import { EmbedController } from './embed.controller';
import { EmbedService } from './embed.service';
import { ChatbotsModule } from '../chatbots/chatbots.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { FirebaseModule } from '../firebase/firebase.module';

@Module({
  imports: [ChatbotsModule, ConversationsModule, FirebaseModule],
  controllers: [EmbedController],
  providers: [EmbedService],
  exports: [EmbedService],
})
export class EmbedModule {}
