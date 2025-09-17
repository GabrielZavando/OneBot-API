import { Module } from '@nestjs/common';
import { KnowledgeService } from './knowledge.service';
import { KnowledgeController } from './knowledge.controller';
import { RagPolicyService } from './services/rag-policy.service';
import { RetrievalService } from './services/retrieval.service';
import { ContextBuilderService } from './services/context-builder.service';
import { CoreModule } from '../core/core.module';
import { LlmModule } from '../llm/llm.module';
import { BotsModule } from '../bots/bots.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { AuthModule } from '../auth/auth.module';

/**
 * Knowledge Module - Módulo de gestión de conocimiento y RAG
 * 
 * Responsabilidades:
 * - Orquestación completa de RAG (policy, retrieval, context, generation)
 * - Integración con Qdrant para vectorstore
 * - Chunking e indexación de documentos
 * - Políticas configurables de RAG
 * - Estrategias de retrieval (similarity, MMR, hybrid)
 */
@Module({
  imports: [
    CoreModule,
    LlmModule,
    BotsModule,
    ProfilesModule,
    AuthModule,
  ],
  providers: [
    KnowledgeService,
    RagPolicyService,
    RetrievalService,
    ContextBuilderService,
  ],
  controllers: [KnowledgeController],
  exports: [
    KnowledgeService,
    RagPolicyService,
    RetrievalService,
    ContextBuilderService,
  ],
})
export class KnowledgeModule {}
