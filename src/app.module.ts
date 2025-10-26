import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import aiConfig from './core/config/ai.config';
import resilienceConfig from './core/config/resilience.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';

// === NUEVOS MÓDULOS MODULARES ===
import { CoreModule } from './core/core.module';
import { FirebaseModule } from './firebase/firebase.module';
import { AuthModule } from './auth/auth.module';
import { BotsModule } from './bots/bots.module';
import { ProfilesModule } from './profiles/profiles.module';
import { LlmModule } from './llm/llm.module';
import { KnowledgeModule } from './knowledge/knowledge.module';
import { ConversationsModule } from './conversations/conversations.module';
import { UiModule } from './ui/ui.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [aiConfig, resilienceConfig],
    }),
    // === MÓDULOS NUEVOS MODULARES ===
    CoreModule,          // Core transversal
    FirebaseModule,      // Firebase Admin SDK
    AuthModule,          // Autenticación y autorización
    BotsModule,          // CRUD de bots
    ProfilesModule,      // Gestión de perfiles reutilizables
    LlmModule,           // Orchestración LLM
    KnowledgeModule,     // RAG completo
    ConversationsModule, // Conversaciones y mensajes
    UiModule,            // Widgets y assets
    AnalyticsModule,     // Métricas y analytics
    ChatModule,          // Orquestador de chat completo
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
