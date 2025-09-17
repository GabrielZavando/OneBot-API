import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { CoreModule } from '../core/core.module';
import { AuthModule } from '../auth/auth.module';
import { BotsModule } from '../bots/bots.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { LlmModule } from '../llm/llm.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { AnalyticsModule } from '../analytics/analytics.module';

@Module({
  imports: [
    CoreModule,
    AuthModule,
    BotsModule,
    ProfilesModule,
    KnowledgeModule,
    LlmModule,
    ConversationsModule,
    AnalyticsModule,
  ],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}