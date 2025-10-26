import { Injectable } from '@nestjs/common';
import { LoggerService } from '../core/utils/logger.service';
import { ResilienceService } from '../core/utils/resilience.service';
import { LlmService } from '../llm/llm.service';
import { BotsService } from '../bots/bots.service';
import { ProfilesService } from '../profiles/profiles.service';
import { RagPolicyService } from './services/rag-policy.service';
import { RetrievalService } from './services/retrieval.service';
import { ContextBuilderService } from './services/context-builder.service';
import {
  RagRequest,
  RagResponse,
  RagPolicyConfig,
  RetrievalConfig,
} from './interfaces/rag.interface';
import { ChatMessage, LlmConfig } from '../llm/interfaces/llm.interface';
import { LlmProfile } from '../profiles/interfaces/profile.interface';
import { LlmProfileResponse } from '../profiles/interfaces/profile-response.interface';

/**
 * Knowledge Service - Orquestación completa de RAG
 * 
 * Responsabilidades:
 * - Orquestar todo el pipeline RAG
 * - Decidir cuándo usar retrieval vs LLM directo
 * - Gestionar configuración por bot
 * - Combinar retrieval + generación
 * - Métricas y logging completo
 */
@Injectable()
export class KnowledgeService {
  
  constructor(
    private readonly loggerService: LoggerService,
    private readonly resilienceService: ResilienceService,
    private readonly llmService: LlmService,
    private readonly botsService: BotsService,
    private readonly profilesService: ProfilesService,
    private readonly ragPolicyService: RagPolicyService,
    private readonly retrievalService: RetrievalService,
    private readonly contextBuilderService: ContextBuilderService,
  ) {}

  /**
   * Procesar una consulta RAG completa
   */
  async processRagQuery(request: RagRequest): Promise<RagResponse> {
    const startTime = Date.now();

    try {
      // 1. Obtener configuración del bot
      const botConfig = await this.getBotRagConfig(request.botId);
      
      // 2. Aplicar configuración de la request (override bot config)
      const ragPolicy = request.ragPolicy || botConfig.ragPolicy;
      const retrievalConfig = request.retrievalConfig || botConfig.retrievalConfig;

      // 3. Decidir si usar RAG
      const ragDecision = this.ragPolicyService.shouldUseRag(
        request.query,
        ragPolicy,
        request.ragPolicy?.policy === 'always' || request.ragPolicy?.policy === 'never' 
          ? request.ragPolicy.policy === 'always' 
          : undefined
      );

      // 4. Procesar según decisión
      let response: RagResponse;

      if (ragDecision.useRag) {
        response = await this.processWithRag(request, retrievalConfig, botConfig.llmConfig);
      } else {
        response = await this.processWithoutRag(request, botConfig.llmConfig);
      }

      // 5. Agregar metadata de decisión
      response.usedRag = ragDecision.useRag;
      response.ragDecisionReason = ragDecision.reason;
      response.metadata.executionTime = Date.now() - startTime;

      // 6. Log del resultado
      this.loggerService.rag('Query processed', {
        query: request.query.substring(0, 100),
        botId: request.botId,
        usedRag: response.usedRag,
        reason: response.ragDecisionReason,
        executionTime: response.metadata.executionTime,
        tokenUsage: response.metadata.tokenUsage,
      });

      return response;
    } catch (error) {
      this.loggerService.error('RAG query processing failed', error.stack, 'KnowledgeService', {
        query: request.query.substring(0, 100),
        botId: request.botId,
      });
      throw error;
    }
  }

  /**
   * Procesar consulta con RAG (retrieval + generation)
   */
  private async processWithRag(
    request: RagRequest,
    retrievalConfig: RetrievalConfig,
    llmConfig: LlmConfig,
  ): Promise<RagResponse> {
    // 1. Recuperar documentos relevantes
    const retrievalResult = await this.retrievalService.retrieveDocuments(
      request.query,
      request.botId,
      retrievalConfig,
    );

    // 2. Construir contexto
    const ragContext = this.contextBuilderService.buildContext(
      request.query,
      retrievalResult.documents,
    );

    // 3. Preparar mensajes para LLM
    const systemPrompt = this.contextBuilderService.formatSystemPrompt(ragContext);
    const messages: ChatMessage[] = [
      {
        role: 'user',
        content: request.query,
      },
    ];

    // 4. Configurar LLM con system prompt
    const enhancedLlmConfig: LlmConfig = {
      ...llmConfig,
      systemPrompt,
    };

    // 5. Generar respuesta
    const llmResponse = await this.llmService.chatCompletion({
      messages,
      config: enhancedLlmConfig,
    });

    return {
      answer: llmResponse.content,
      context: ragContext,
      usedRag: true,
      metadata: {
        executionTime: 0, // Se calculará en el método principal
        tokenUsage: llmResponse.usage,
      },
    };
  }

  /**
   * Procesar consulta sin RAG (solo LLM)
   */
  private async processWithoutRag(
    request: RagRequest,
    llmConfig: LlmConfig,
  ): Promise<RagResponse> {
    const messages: ChatMessage[] = [
      {
        role: 'user',
        content: request.query,
      },
    ];

    const llmResponse = await this.llmService.chatCompletion({
      messages,
      config: llmConfig,
    });

    return {
      answer: llmResponse.content,
      usedRag: false,
      metadata: {
        executionTime: 0, // Se calculará en el método principal
        tokenUsage: llmResponse.usage,
      },
    };
  }

  /**
   * Obtener configuración RAG del bot
   */
  private async getBotRagConfig(botId: string): Promise<{
    ragPolicy: RagPolicyConfig;
    retrievalConfig: RetrievalConfig;
    llmConfig: LlmConfig;
  }> {
    try {
      // Obtener configuración del bot
      const botOrchestration = await this.botsService.getOrchestrationConfig(botId);

      // Obtener perfil LLM
      let llmConfig: LlmConfig;
      if (botOrchestration.llmProfileId) {
        const profileResponse = await this.profilesService.findOne(botOrchestration.llmProfileId);
        
        // Verificar que sea un perfil LLM
        if (profileResponse.type === 'llm') {
          const llmProfile = profileResponse as LlmProfileResponse;
          llmConfig = {
            provider: llmProfile.provider,
            model: llmProfile.model,
            apiKey: llmProfile.hasApiKey ? 'configured' : undefined, // No exponer la API key real
            ...llmProfile.config,
          };
        } else {
          // Configuración por defecto
          llmConfig = {
            provider: 'openai' as any,
            model: 'gpt-3.5-turbo',
            temperature: 0.7,
            maxTokens: 4000,
          };
        }

        // Configuración de política RAG (por ahora por defecto)
        const ragPolicy = this.ragPolicyService.getDefaultPolicyConfig();

        // Configuración de retrieval (por ahora por defecto)
        const retrievalConfig = this.retrievalService.getDefaultRetrievalConfig();

        return {
          ragPolicy,
          retrievalConfig,
          llmConfig,
        };
      } else {
        // Si no hay perfil LLM configurado, usar configuración por defecto
        const llmConfig: LlmConfig = {
          provider: 'openai' as any,
          model: 'gpt-3.5-turbo',
          temperature: 0.7,
          maxTokens: 4000,
        };

        const ragPolicy = this.ragPolicyService.getDefaultPolicyConfig();
        const retrievalConfig = this.retrievalService.getDefaultRetrievalConfig();

        return {
          ragPolicy,
          retrievalConfig,
          llmConfig,
        };
      }
    } catch (error) {
      this.loggerService.error('Failed to get bot RAG config', error.stack, 'KnowledgeService', { botId });
      
      // Fallback a configuración por defecto
      return {
        ragPolicy: this.ragPolicyService.getDefaultPolicyConfig(),
        retrievalConfig: this.retrievalService.getDefaultRetrievalConfig(),
        llmConfig: {
          provider: 'openai' as any,
          model: 'gpt-3.5-turbo',
          temperature: 0.7,
          maxTokens: 4000,
        },
      };
    }
  }

  /**
   * Ingestar documento en el vectorstore
   */
  async ingestDocument(
    content: string,
    botId: string,
    metadata?: Record<string, any>,
  ): Promise<{ success: boolean; documentId?: string }> {
    try {
      // TODO: Implementar chunking e indexación real
      this.loggerService.log('Document ingested', 'KnowledgeService', {
        botId,
        contentLength: content.length,
        hasMetadata: !!metadata,
      });

      return {
        success: true,
        documentId: `doc_${Date.now()}`,
      };
    } catch (error) {
      this.loggerService.error('Document ingestion failed', error.stack, 'KnowledgeService', { botId });
      throw error;
    }
  }

  /**
   * Buscar documentos (sin generación)
   */
  async searchDocuments(
    query: string,
    botId: string,
    config?: Partial<RetrievalConfig>,
  ) {
    const retrievalConfig = {
      ...this.retrievalService.getDefaultRetrievalConfig(),
      ...config,
    };

    return this.retrievalService.retrieveDocuments(query, botId, retrievalConfig);
  }
}
