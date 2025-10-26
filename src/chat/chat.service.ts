import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { LoggerService } from '../core/utils/logger.service';
import { 
  ChatLogEntry, 
  PerformanceMetrics, 
  LogContext 
} from '../core/interfaces/logging.interface';
import { TransactionService, ChatTransactionData } from '../core/services/transaction.service';
import { BotsService } from '../bots/bots.service';
import { ProfilesService } from '../profiles/profiles.service';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { RagPolicyService } from '../knowledge/services/rag-policy.service';
import { LlmService } from '../llm/llm.service';
import { ConversationsService } from '../conversations/conversations.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { 
  ChatMessageRequest, 
  ChatMessageResponse, 
  ChatStreamRequest,
  ChatStreamChunk,
  ChatBotConfig,
  ChatProcessingMetrics 
} from './interfaces/chat.interface';
import { RagRequest } from '../knowledge/interfaces/rag.interface';
import { ChatCompletionRequest } from '../llm/interfaces/llm.interface';
import { Observable } from 'rxjs';

@Injectable()
export class ChatService {
  constructor(
    private readonly logger: LoggerService,
    private readonly transactionService: TransactionService,
    private readonly botsService: BotsService,
    private readonly profilesService: ProfilesService,
    private readonly knowledgeService: KnowledgeService,
    private readonly ragPolicyService: RagPolicyService,
    private readonly llmService: LlmService,
    private readonly conversationsService: ConversationsService,
    private readonly analyticsService: AnalyticsService,
  ) {}

  async processMessage(uid: string, request: ChatMessageRequest): Promise<ChatMessageResponse> {
    const metrics: ChatProcessingMetrics = {
      startTime: Date.now(),
    };

    try {
      this.logger.log(`Iniciando procesamiento de mensaje para bot ${request.botId}`, 'ChatService');

      const { botId, conversationId, message, context, overrides } = request;

      // 1. Obtener y validar configuración del bot
      const startBotRetrieval = Date.now();
      const botConfig = await this.getBotConfiguration(uid, botId);
      metrics.botRetrievalTime = Date.now() - startBotRetrieval;

      // 2. Obtener o crear conversación
      const resolvedConversationId = conversationId || await this.createConversation(uid, botId);

      // 3. Guardar mensaje del usuario
      const userMessage = await this.conversationsService.sendMessage(uid, resolvedConversationId, {
        role: 'user',
        content: message,
        metadata: context,
      });

      // 4. Decidir si usar RAG con Policy avanzada
      const startRagDecision = Date.now();
      let useRag = false;
      let ragDecisionReason = '';
      let ragGateResults: Record<string, boolean> | undefined;

      // Verificar si el bot tiene vectorstore configurado
      const hasVectorstore = botConfig.bot.useVectorstore && botConfig.vectorstoreProfile;
      
      if (!hasVectorstore) {
        useRag = false;
        ragDecisionReason = 'Bot sin vectorstore configurado';
      } else {
        // Obtener configuración de RAG Policy del vectorstore profile (o usar por defecto)
        const ragPolicyConfig = botConfig.vectorstoreProfile?.ragPolicy || 
          this.ragPolicyService.getDefaultPolicyConfig();

        // Verificar override explícito
        const forceRag = overrides?.useRag;

        // Usar RagPolicyService para decidir
        const ragDecision = this.ragPolicyService.shouldUseRag(
          message, 
          ragPolicyConfig, 
          forceRag
        );

        useRag = ragDecision.useRag;
        ragDecisionReason = ragDecision.reason;
        ragGateResults = ragDecision.gateResults;

        this.logger.debug(
          `RAG Policy decision: ${useRag ? 'USE' : 'SKIP'} - ${ragDecisionReason}`,
          'ChatService',
          { 
            policy: ragPolicyConfig.policy,
            gates: ragGateResults,
            messageLength: message.length 
          }
        );
      }

      let ragContext = null;
      metrics.ragDecisionTime = Date.now() - startRagDecision;

      // 5. Ejecutar RAG si es necesario
      if (useRag && botConfig.vectorstoreProfile) {
        const startRagExecution = Date.now();
        
        const ragRequest: RagRequest = {
          botId,
          query: message,
          // Usando configuración simplificada por ahora
        };

        const ragResponse = await this.knowledgeService.processRagQuery(ragRequest);
        ragContext = ragResponse.context;
        
        metrics.ragExecutionTime = Date.now() - startRagExecution;
        this.logger.log(`RAG ejecutado: ${ragResponse.context?.documents?.length || 0} documentos recuperados`, 'ChatService');
      }

      // 6. Preparar contexto de conversación
      const conversationHistory = await this.conversationsService.getHistory(
        uid,
        resolvedConversationId,
        10 // últimos 10 mensajes
      );

      // 7. Generar respuesta con LLM
      const startLlmTime = Date.now();
      
      const llmRequest: ChatCompletionRequest = {
        messages: this.buildChatMessages(botConfig, conversationHistory, message, ragContext),
        config: {
          ...botConfig.llmProfile.config,
          ...overrides?.llmConfig,
        },
      };

      const llmResponse = await this.llmService.chatCompletion(llmRequest);
      metrics.llmTime = Date.now() - startLlmTime;

      // 8. Guardar respuesta del asistente
      const startPersistence = Date.now();
      const assistantMessage = await this.conversationsService.sendMessage(uid, resolvedConversationId, {
        role: 'assistant',
        content: llmResponse.content,
        llmMetadata: {
          provider: botConfig.llmProfile.provider,
          model: llmResponse.model,
          executionTime: metrics.llmTime,
        },
        ragMetadata: useRag ? {
          usedRag: true,
          documentsUsed: ragContext?.documents?.length || 0,
          ragDecisionReason,
        } : undefined,
        tokenUsage: llmResponse.usage,
        cost: this.calculateEstimatedCost(llmResponse.usage, botConfig.llmProfile.provider),
      });
      metrics.persistenceTime = Date.now() - startPersistence;

      // 9. Registrar analytics (cuando esté implementado)
      const startAnalytics = Date.now();
      try {
        // TODO: Implementar método recordChatInteraction en AnalyticsService
        // await this.analyticsService.recordChatInteraction({...});
        this.logger.log('Analytics pendiente de implementar', 'ChatService');
      } catch (analyticsError) {
        this.logger.warn(`Error registrando analytics: ${analyticsError.message}`, 'ChatService');
      }
      metrics.analyticsTime = Date.now() - startAnalytics;

      // 10. Calcular métricas finales
      metrics.totalTime = Date.now() - metrics.startTime;

      const response: ChatMessageResponse = {
        conversationId: resolvedConversationId,
        userMessageId: userMessage.id,
        assistantMessageId: assistantMessage.id,
        response: llmResponse.content,
        usedRag: useRag,
        ragContext: ragContext || undefined,
        metrics: {
          totalTime: metrics.totalTime,
          ragTime: metrics.ragExecutionTime,
          llmTime: metrics.llmTime,
          tokenUsage: llmResponse.usage,
          estimatedCost: this.calculateEstimatedCost(llmResponse.usage, botConfig.llmProfile.provider),
        },
        metadata: {
          ragDecisionReason,
          documentsRetrieved: ragContext?.documents?.length || 0,
          llmProvider: botConfig.llmProfile.provider,
          llmModel: llmResponse.model,
        },
      };

      this.logger.log(`Mensaje procesado exitosamente en ${metrics.totalTime}ms`, 'ChatService');

      // Log estructurado de operación completada
      this.logChatOperation('completed', {
        botId: request.botId,
        conversationId: resolvedConversationId,
        metrics: {
          totalTime: metrics.totalTime!,
          botRetrievalTime: metrics.botRetrievalTime,
          ragDecisionTime: metrics.ragDecisionTime,
          ragExecutionTime: metrics.ragExecutionTime,
          llmTime: metrics.llmTime,
          persistenceTime: metrics.persistenceTime,
          analyticsTime: metrics.analyticsTime,
        },
        rag: {
          usedRag: !!ragContext,
          documentsRetrieved: ragContext?.documents?.length || 0,
          ragDecisionReason,
        },
        llm: {
          provider: botConfig.llmProfile.provider,
          model: llmResponse.model,
          totalTokens: llmResponse.usage.totalTokens,
          promptTokens: llmResponse.usage.promptTokens,
          completionTokens: llmResponse.usage.completionTokens,
        },
      });

      return response;

    } catch (error) {
      // Log estructurado de error
      this.logChatOperation('error', {
        botId: request.botId,
        conversationId: request.conversationId,
        metrics: {
          totalTime: Date.now() - metrics.startTime,
          botRetrievalTime: metrics.botRetrievalTime,
          ragDecisionTime: metrics.ragDecisionTime,
          ragExecutionTime: metrics.ragExecutionTime,
          llmTime: metrics.llmTime,
          persistenceTime: metrics.persistenceTime,
          analyticsTime: metrics.analyticsTime,
        },
        metadata: {
          errorMessage: error.message,
          errorType: error.constructor.name,
        },
      });

      this.logger.error(`Error procesando mensaje: ${error.message}`, error.stack, 'ChatService');
      throw new BadRequestException(`Error interno procesando mensaje: ${error.message}`);
    }
  }

  /**
   * Procesar mensaje con persistencia transaccional atómica
   * 
   * Esta versión garantiza que userMsg, assistantMsg y analytics
   * se escriban de forma atómica o no se escriban en absoluto.
   */
  async processMessageWithTransaction(uid: string, request: ChatMessageRequest): Promise<ChatMessageResponse> {
    const metrics: ChatProcessingMetrics = {
      startTime: Date.now(),
    };

    try {
      this.logger.log(`Iniciando procesamiento transaccional de mensaje para bot ${request.botId}`, 'ChatService');

      const { botId, conversationId, message, context, overrides } = request;

      // 1. Obtener y validar configuración del bot
      const startBotRetrieval = Date.now();
      const botConfig = await this.getBotConfiguration(uid, botId);
      metrics.botRetrievalTime = Date.now() - startBotRetrieval;

      // 2. Obtener o crear conversación
      const resolvedConversationId = conversationId || await this.createConversation(uid, botId);

      // 3. Decidir si usar RAG con Policy avanzada
      const startRagDecision = Date.now();
      let useRag = false;
      let ragDecisionReason = '';
      let ragGateResults: Record<string, boolean> | undefined;

      // Verificar si el bot tiene vectorstore configurado
      const hasVectorstore = botConfig.bot.useVectorstore && botConfig.vectorstoreProfile;
      
      if (!hasVectorstore) {
        useRag = false;
        ragDecisionReason = 'Bot sin vectorstore configurado';
      } else {
        // Obtener configuración de RAG Policy del vectorstore profile (o usar por defecto)
        const ragPolicyConfig = botConfig.vectorstoreProfile?.ragPolicy || 
          this.ragPolicyService.getDefaultPolicyConfig();

        // Verificar override explícito
        const forceRag = overrides?.useRag;

        // Usar RagPolicyService para decidir
        const ragDecision = this.ragPolicyService.shouldUseRag(
          message, 
          ragPolicyConfig, 
          forceRag
        );

        useRag = ragDecision.useRag;
        ragDecisionReason = ragDecision.reason;
        ragGateResults = ragDecision.gateResults;

        this.logger.debug(
          `RAG Policy decision (transaction): ${useRag ? 'USE' : 'SKIP'} - ${ragDecisionReason}`,
          'ChatService',
          { 
            policy: ragPolicyConfig.policy,
            gates: ragGateResults,
            messageLength: message.length 
          }
        );
      }

      let ragContext = null;
      metrics.ragDecisionTime = Date.now() - startRagDecision;

      // 4. Ejecutar RAG si es necesario
      if (useRag && botConfig.vectorstoreProfile) {
        const startRagExecution = Date.now();
        
        const ragRequest: RagRequest = {
          botId,
          query: message,
        };

        const ragResponse = await this.knowledgeService.processRagQuery(ragRequest);
        ragContext = ragResponse.context;
        
        metrics.ragExecutionTime = Date.now() - startRagExecution;
        this.logger.log(`RAG ejecutado: ${ragResponse.context?.documents?.length || 0} documentos recuperados`, 'ChatService');
      }

      // 5. Preparar contexto de conversación (solo lectura, no afecta transacción)
      const conversationHistory = await this.conversationsService.getHistory(
        uid,
        resolvedConversationId,
        10
      );

      // 6. Generar respuesta con LLM
      const startLlmTime = Date.now();
      
      const llmRequest: ChatCompletionRequest = {
        messages: this.buildChatMessages(botConfig, conversationHistory, message, ragContext),
        config: {
          ...botConfig.llmProfile.config,
          ...overrides?.llmConfig,
        },
      };

      const llmResponse = await this.llmService.chatCompletion(llmRequest);
      metrics.llmTime = Date.now() - startLlmTime;

      // 7. Calcular costos y tokens
      const totalTokens = (llmResponse.usage?.promptTokens || 0) + (llmResponse.usage?.completionTokens || 0);
      const estimatedCost = this.calculateEstimatedCost(llmResponse.usage, botConfig.llmProfile.provider);

      // 8. Preparar datos para transacción atómica
      const startTransaction = Date.now();
      
      const transactionData: ChatTransactionData = {
        userMessage: {
          conversationId: resolvedConversationId,
          content: message,
          role: 'user',
          metadata: context,
        },
        assistantMessage: {
          content: llmResponse.content,
          tokenUsage: llmResponse.usage ? {
            promptTokens: llmResponse.usage.promptTokens,
            completionTokens: llmResponse.usage.completionTokens,
            totalTokens: totalTokens,
          } : undefined,
          llmMetadata: {
            provider: botConfig.llmProfile.provider,
            model: llmResponse.model,
            executionTime: metrics.llmTime!,
            finishReason: llmResponse.finishReason,
          },
          ragMetadata: useRag ? {
            usedRag: true,
            documentsUsed: ragContext?.documents?.length || 0,
            retrievalTime: metrics.ragExecutionTime,
            ragDecisionReason,
            sources: ragContext?.documents?.map(doc => doc.metadata?.source).filter(Boolean) || [],
          } : {
            usedRag: false,
            ragDecisionReason,
          },
          cost: estimatedCost,
        },
        analytics: {
          events: [
            // Evento de mensaje enviado por el usuario
            {
              eventType: 'message_sent',
              data: {
                role: 'user',
                messageLength: message.length,
                usedRag: false,
              },
              context: {
                userAgent: context?.userAgent,
                ip: context?.ip,
              },
            },
            // Evento de respuesta del asistente
            {
              eventType: 'message_sent',
              data: {
                role: 'assistant',
                messageLength: llmResponse.content.length,
                tokenUsage: llmResponse.usage,
                cost: estimatedCost,
                responseTime: metrics.llmTime,
                usedRag: useRag,
                ragData: useRag ? {
                  query: message,
                  documentsFound: ragContext?.documents?.length || 0,
                  retrievalTime: metrics.ragExecutionTime || 0,
                  success: true,
                } : undefined,
                llmData: {
                  provider: botConfig.llmProfile.provider,
                  model: llmResponse.model,
                  temperature: botConfig.llmProfile.config.temperature,
                  success: true,
                },
              },
            },
          ],
        },
        conversationMetrics: {
          incrementMessageCount: 2, // user + assistant
          incrementTokens: totalTokens,
          incrementCost: estimatedCost,
          updateLastActivity: new Date(),
        },
      };

      // 9. Ejecutar transacción atómica
      const transactionResult = await this.transactionService.executeChatTransaction(
        uid,
        botId,
        transactionData,
        {
          maxRetries: 3,
          retryDelayMs: 1000,
          timeoutMs: 30000,
        }
      );

      metrics.transactionTime = Date.now() - startTransaction;

      // 10. Calcular métricas finales
      metrics.totalTime = Date.now() - metrics.startTime;

      const response: ChatMessageResponse = {
        conversationId: resolvedConversationId,
        userMessageId: transactionResult.userMessageId,
        assistantMessageId: transactionResult.assistantMessageId!,
        response: llmResponse.content,
        usedRag: useRag,
        ragContext: ragContext || undefined,
        metadata: {
          ragDecisionReason: ragContext ? 'RAG usado según política del bot' : 'RAG no requerido',
          documentsRetrieved: ragContext?.documents?.length || 0,
          llmProvider: 'openai', // Por defecto, se puede mejorar más adelante
          llmModel: llmResponse.model,
        },
        metrics: {
          totalTime: metrics.totalTime,
          botRetrievalTime: metrics.botRetrievalTime!,
          ragDecisionTime: metrics.ragDecisionTime!,
          ragExecutionTime: metrics.ragExecutionTime || 0,
          llmTime: metrics.llmTime!,
          transactionTime: metrics.transactionTime!,
          tokenUsage: llmResponse.usage || { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
          tokensUsed: totalTokens,
          estimatedCost: estimatedCost,
        },
      };

      this.logger.log(
        `Mensaje procesado exitosamente con transacción atómica en ${metrics.totalTime}ms`,
        'ChatService',
        {
          conversationId: resolvedConversationId,
          userMessageId: transactionResult.userMessageId,
          assistantMessageId: transactionResult.assistantMessageId,
          transactionTime: metrics.transactionTime,
          tokensUsed: totalTokens,
          usedRag: useRag,
        }
      );

      return response;

    } catch (error) {
      this.logger.error(
        `Error en procesamiento transaccional de mensaje: ${error.message}`,
        error.stack,
        'ChatService',
        {
          uid,
          botId: request.botId,
          conversationId: request.conversationId,
          totalTime: Date.now() - metrics.startTime,
        }
      );

      throw new BadRequestException(`Error interno procesando mensaje: ${error.message}`);
    }
  }

  async getChatHistory(uid: string, conversationId: string) {
    try {
      return await this.conversationsService.getHistory(conversationId, uid);
    } catch (error) {
      this.logger.error('Error obteniendo historial', error.stack, 'ChatService');
      throw new BadRequestException('Error obteniendo historial de chat');
    }
  }

  async createConversation(uid: string, botId: string, title?: string): Promise<string> {
    try {
      const conversation = await this.conversationsService.create(uid, {
        botId,
        title: title || 'Nueva conversación',
      });
      return conversation.id;
    } catch (error) {
      this.logger.error('Error creando conversación', error.stack, 'ChatService');
      throw new BadRequestException('Error creando conversación');
    }
  }

  /**
   * Procesar mensaje con streaming
   */
  async processMessageStream(uid: string, request: ChatStreamRequest): Promise<Observable<ChatStreamChunk>> {
    const metrics: ChatProcessingMetrics = {
      startTime: Date.now(),
    };

    return new Observable<ChatStreamChunk>((observer) => {
      this.processMessageStreamInternal(uid, request, observer, metrics)
        .catch((error) => {
          observer.next({
            type: 'error',
            error: {
              message: error.message,
              code: error.code || 'INTERNAL_ERROR',
            },
          });
          observer.complete();
        });
    });
  }

  private async processMessageStreamInternal(
    uid: string,
    request: ChatStreamRequest,
    observer: any,
    metrics: ChatProcessingMetrics,
  ): Promise<void> {
    try {
      observer.next({ type: 'start' });

      const { botId, conversationId, message, context, overrides } = request;

      // 1. Obtener configuración del bot
      const startBotRetrieval = Date.now();
      const botConfig = await this.getBotConfiguration(uid, botId);
      metrics.botRetrievalTime = Date.now() - startBotRetrieval;

      // 2. Obtener o crear conversación
      const resolvedConversationId = typeof conversationId === 'string' 
        ? conversationId 
        : await this.createConversation(uid, botId);

      // 3. Guardar mensaje del usuario
      const userMessage = await this.conversationsService.sendMessage(uid, resolvedConversationId, {
        role: 'user',
        content: message,
        metadata: context,
      });

      // 4. Decidir y ejecutar RAG si es necesario
      const useRag = overrides?.useRag ?? botConfig.bot.useVectorstore;
      let ragContext = null;

      if (useRag && botConfig.vectorstoreProfile) {
        const startRagExecution = Date.now();
        
        const ragRequest: RagRequest = {
          botId,
          query: message,
        };

        const ragResponse = await this.knowledgeService.processRagQuery(ragRequest);
        ragContext = ragResponse.context;
        metrics.ragExecutionTime = Date.now() - startRagExecution;

        // Enviar contexto RAG
        observer.next({
          type: 'rag_context',
          ragContext,
        });
      }

      // 5. Preparar contexto de conversación
      const conversationHistory = await this.conversationsService.getHistory(
        uid,
        resolvedConversationId,
        10
      );

      // 6. Generar respuesta con streaming
      const startLlmTime = Date.now();
      
      const llmRequest: ChatCompletionRequest = {
        messages: this.buildChatMessages(botConfig, conversationHistory, message, ragContext),
        config: {
          ...botConfig.llmProfile.config,
          ...overrides?.llmConfig,
          stream: true,
        },
      };

      const llmStream = this.llmService.chatCompletionStream(llmRequest);
      let fullResponse = '';
      let finalUsage = null;

      // Stream de respuesta LLM
      for await (const chunk of llmStream) {
        if (chunk.content) {
          fullResponse += chunk.content;
          observer.next({
            type: 'content',
            content: chunk.content,
          });
        }
        if (chunk.usage) {
          finalUsage = chunk.usage;
        }
      }

      metrics.llmTime = Date.now() - startLlmTime;

      // 7. Guardar respuesta completa
      const assistantMessage = await this.conversationsService.sendMessage(uid, resolvedConversationId, {
        role: 'assistant',
        content: fullResponse,
        llmMetadata: {
          provider: botConfig.llmProfile.provider,
          model: 'model-placeholder', // Se obtendría del response del LLM
          executionTime: metrics.llmTime || 0,
        },
        ragMetadata: useRag ? {
          usedRag: true,
          documentsUsed: ragContext?.documents?.length || 0,
        } : undefined,
        tokenUsage: finalUsage || undefined,
        cost: finalUsage ? this.calculateEstimatedCost(finalUsage, botConfig.llmProfile.provider) : 0,
      });

      // 8. Calcular métricas finales
      metrics.totalTime = Date.now() - metrics.startTime;

      // Enviar métricas finales
      observer.next({
        type: 'metrics',
        metrics: {
          totalTime: metrics.totalTime,
          ragTime: metrics.ragExecutionTime,
          llmTime: metrics.llmTime,
          tokenUsage: finalUsage || {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
          },
          estimatedCost: finalUsage ? this.calculateEstimatedCost(finalUsage, botConfig.llmProfile.provider) : 0,
        },
      });

      observer.next({ type: 'end', done: true });
      observer.complete();

    } catch (error) {
      observer.next({
        type: 'error',
        error: {
          message: error.message,
          code: 'PROCESSING_ERROR',
        },
      });
      observer.complete();
    }
  }

  /**
   * Obtener configuración completa del bot con perfiles resueltos
   */
  private async getBotConfiguration(uid: string, botId: string): Promise<ChatBotConfig> {
    const bot = await this.botsService.findOne(botId, uid);
    if (!bot) {
      throw new NotFoundException(`Bot ${botId} no encontrado`);
    }

    // Obtener perfiles usando el método correcto
    const [llmProfile, vectorstoreProfile, uiProfile] = await Promise.all([
      bot.llmProfileId ? this.profilesService.findOne(bot.llmProfileId, uid) : null,
      bot.vectorstoreProfileId ? this.profilesService.findOne(bot.vectorstoreProfileId, uid) : null,
      bot.uiProfileId ? this.profilesService.findOne(bot.uiProfileId, uid) : null,
    ]);

    if (!llmProfile || llmProfile.type !== 'llm') {
      throw new BadRequestException('El bot debe tener un perfil LLM configurado');
    }

    if (!uiProfile || uiProfile.type !== 'ui') {
      throw new BadRequestException('El bot debe tener un perfil UI configurado');
    }

    return {
      bot: {
        id: bot.id,
        name: bot.name,
        systemPrompt: bot.settings?.systemPrompt || 'Eres un asistente útil.',
        useVectorstore: bot.useVectorstore,
      },
      llmProfile: {
        id: llmProfile.id,
        provider: llmProfile.provider,
        config: llmProfile.config,
        apiKeyHash: 'hash-placeholder', // Se calcularía del apiKey cifrado
      },
      vectorstoreProfile: vectorstoreProfile && vectorstoreProfile.type === 'vectorstore' ? {
        id: vectorstoreProfile.id,
        provider: vectorstoreProfile.provider,
        config: vectorstoreProfile.config,
        ragPolicy: 'auto', // Valor por defecto
      } : undefined,
      uiProfile: {
        id: uiProfile.id,
        theme: uiProfile.config.theme || 'light',
        settings: uiProfile.config,
      },
    };
  }

  /**
   * Construir mensajes para el LLM
   */
  private buildChatMessages(
    botConfig: ChatBotConfig,
    conversationHistory: any[],
    currentMessage: string,
    ragContext: any
  ): any[] {
    const messages = [];

    // System prompt
    let systemPrompt = botConfig.bot.systemPrompt;
    
    // Agregar contexto RAG al system prompt si está disponible
    if (ragContext && ragContext.documents?.length > 0) {
      const contextText = ragContext.documents
        .map((doc: any) => `${doc.content}`)
        .join('\n\n');
      
      systemPrompt += `\n\nContexto relevante:\n${contextText}`;
    }

    messages.push({
      role: 'system',
      content: systemPrompt,
    });

    // Historial de conversación (últimos mensajes)
    conversationHistory
      .slice(-10) // Solo últimos 10 mensajes
      .forEach(msg => {
        messages.push({
          role: msg.role,
          content: msg.content,
        });
      });

    // Mensaje actual
    messages.push({
      role: 'user',
      content: currentMessage,
    });

    return messages;
  }

  /**
   * Calcular costo estimado basado en el uso de tokens
   */
  private calculateEstimatedCost(tokenUsage: any, provider: string): number {
    if (!tokenUsage) return 0;
    
    // Precios aproximados por 1K tokens (actualizar según proveedores)
    const pricing: Record<string, { input: number; output: number }> = {
      openai: { input: 0.0015, output: 0.002 },
      anthropic: { input: 0.008, output: 0.024 },
      google: { input: 0.00125, output: 0.00375 },
    };

    const prices = pricing[provider] || pricing.openai;
    
    const inputCost = (tokenUsage.promptTokens / 1000) * prices.input;
    const outputCost = (tokenUsage.completionTokens / 1000) * prices.output;
    
    return inputCost + outputCost;
  }

  /**
   * Helper para logging estructurado de operaciones de chat
   */
  private logChatOperation(
    operation: 'started' | 'completed' | 'error',
    data: {
      botId: string;
      conversationId?: string;
      metrics: Partial<PerformanceMetrics>;
      rag?: {
        usedRag: boolean;
        documentsRetrieved: number;
        ragDecisionReason?: string;
      };
      llm?: {
        provider: string;
        model: string;
        totalTokens: number;
        promptTokens: number;
        completionTokens: number;
      };
      metadata?: Record<string, any>;
    }
  ) {
    // Obtener requestId del contexto del request actual si está disponible
    const requestId = this.getRequestId();

    const logEntry: ChatLogEntry = {
      type: 'chat_operation',
      level: operation === 'error' ? 'error' : 'info',
      message: `Chat ${operation}: Bot ${data.botId}`,
      timestamp: new Date().toISOString(),
      operation,
      requestId,
      botId: data.botId,
      conversationId: data.conversationId,
      metrics: data.metrics as PerformanceMetrics,
      rag: data.rag ? {
        usedRag: data.rag.usedRag,
        ragDecisionReason: data.rag.ragDecisionReason,
        documentsRetrieved: data.rag.documentsRetrieved,
      } : undefined,
      llm: data.llm ? {
        provider: data.llm.provider,
        model: data.llm.model,
        promptTokens: data.llm.promptTokens,
        completionTokens: data.llm.completionTokens,
        totalTokens: data.llm.totalTokens,
      } : undefined,
      metadata: data.metadata ? {
        success: operation === 'completed',
        errorMessage: operation === 'error' ? data.metadata.errorMessage : undefined,
        errorType: operation === 'error' ? data.metadata.errorType : undefined,
        ...data.metadata,
      } : {
        success: operation === 'completed',
      },
    };

    this.logger.chatOperation(logEntry);

    // Log adicional específico para decisiones RAG
    if (data.rag) {
      this.logger.ragDecision(
        {
          usedRag: data.rag.usedRag,
          ragDecisionReason: data.rag.ragDecisionReason,
          documentsRetrieved: data.rag.documentsRetrieved,
        },
        {
          requestId,
          botId: data.botId,
          conversationId: data.conversationId,
        }
      );
    }

    // Log adicional específico para operaciones LLM
    if (data.llm) {
      this.logger.llmOperation(
        'response',
        {
          provider: data.llm.provider,
          model: data.llm.model,
          totalTokens: data.llm.totalTokens,
          promptTokens: data.llm.promptTokens,
          completionTokens: data.llm.completionTokens,
          responseTime: data.metrics.llmTime,
        },
        {
          requestId,
          botId: data.botId,
          conversationId: data.conversationId,
        }
      );
    }
  }

  /**
   * Obtener requestId del contexto de la request HTTP actual
   */
  private getRequestId(): string | undefined {
    // En un entorno real, esto se obtendría del contexto de NestJS
    // o de un servicio de contexto asyncrono
    // Por ahora retornamos undefined, el interceptor ya maneja esto
    return undefined;
  }
}