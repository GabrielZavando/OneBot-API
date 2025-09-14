import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import aiConfig from './config/ai.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FirebaseModule } from './firebase/firebase.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ChatbotsModule } from './chatbots/chatbots.module';
import { ChannelsModule } from './channels/channels.module';
import { KnowledgeModule } from './knowledge/knowledge.module';
import { VectorstoreModule } from './vectorstore/vectorstore.module';
import { LlmModule } from './llm/llm.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { ConversationsModule } from './conversations/conversations.module';
import { CommonModule } from './common/common.module';
import { AdminModule } from './admin/admin.module';
import { FilesModule } from './files/files.module';
import { EmbedModule } from './embed/embed.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [aiConfig],
    }),
  FirebaseModule,
  CommonModule,
    AuthModule,
    UsersModule,
    // Plataformas iniciales para chatbots
    ChatbotsModule,
    ChannelsModule,
    KnowledgeModule,
    VectorstoreModule,
    LlmModule,
    AnalyticsModule,
  ConversationsModule,
  AdminModule,
  FilesModule,
  EmbedModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
