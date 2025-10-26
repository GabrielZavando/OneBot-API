import { Injectable } from '@nestjs/common';
import { FirebaseService } from '../../firebase/firebase.service';
import { LoggerService } from '../utils/logger.service';
import * as admin from 'firebase-admin';

/**
 * Operaciones transaccionales para el contexto de chat
 */
export interface ChatTransactionData {
  userMessage: {
    conversationId: string;
    content: string;
    role: 'user' | 'assistant' | 'system';
    metadata?: Record<string, any>;
  };
  assistantMessage?: {
    content: string;
    tokenUsage?: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
    llmMetadata?: {
      provider: string;
      model: string;
      executionTime: number;
      finishReason?: string;
    };
    ragMetadata?: {
      usedRag: boolean;
      documentsUsed?: number;
      retrievalTime?: number;
      ragDecisionReason?: string;
      sources?: string[];
    };
    cost?: number;
  };
  analytics: {
    events: Array<{
      eventType: string;
      data: Record<string, any>;
      context?: Record<string, any>;
    }>;
  };
  conversationMetrics: {
    incrementMessageCount: number;
    incrementTokens?: number;
    incrementCost?: number;
    updateLastActivity: Date;
  };
}

/**
 * Resultado de una transacción de chat
 */
export interface ChatTransactionResult {
  userMessageId: string;
  assistantMessageId?: string;
  analyticsEventIds: string[];
  conversationUpdated: boolean;
  executionTime: number;
}

/**
 * Configuración de retry para transacciones
 */
export interface TransactionConfig {
  maxRetries?: number;
  retryDelayMs?: number;
  timeoutMs?: number;
}

/**
 * Servicio centralizado para manejar transacciones atómicas
 * 
 * Responsabilidades:
 * - Ejecutar transacciones Firestore con rollback automático
 * - Manejar operaciones complejas de chat (userMsg + assistantMsg + analytics)
 * - Garantizar consistencia de datos
 * - Implementar retry logic y timeouts
 * - Logging detallado de transacciones
 */
@Injectable()
export class TransactionService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Ejecutar transacción atómica para operaciones de chat
   */
  async executeChatTransaction(
    uid: string,
    botId: string,
    data: ChatTransactionData,
    config: TransactionConfig = {}
  ): Promise<ChatTransactionResult> {
    const startTime = Date.now();
    const {
      maxRetries = 3,
      retryDelayMs = 1000,
      timeoutMs = 30000
    } = config;

    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        this.logger.log(
          `Iniciando transacción de chat (intento ${attempt}/${maxRetries})`,
          'TransactionService',
          { uid, botId, conversationId: data.userMessage.conversationId }
        );

        const result = await this.executeWithTimeout(
          () => this.runChatTransaction(uid, botId, data),
          timeoutMs
        );

        this.logger.log(
          `Transacción de chat completada exitosamente`,
          'TransactionService',
          { 
            uid, 
            botId, 
            executionTime: Date.now() - startTime,
            attempt,
            userMessageId: result.userMessageId,
            assistantMessageId: result.assistantMessageId
          }
        );

        return {
          ...result,
          executionTime: Date.now() - startTime
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        this.logger.warn(
          `Error en transacción de chat (intento ${attempt}/${maxRetries}): ${lastError.message}`,
          'TransactionService',
          { uid, botId, attempt, error: lastError.stack }
        );

        // Si no es el último intento, esperar antes de reintentar
        if (attempt < maxRetries) {
          await this.delay(retryDelayMs * attempt); // Backoff exponencial
        }
      }
    }

    // Si llegamos aquí, todos los intentos fallaron
    if (lastError) {
      this.logger.error(
        `Transacción de chat falló después de ${maxRetries} intentos`,
        lastError.stack,
        'TransactionService',
        { uid, botId, totalTime: Date.now() - startTime }
      );

      throw new Error(`Transacción falló después de ${maxRetries} intentos: ${lastError.message}`);
    }

    throw new Error(`Transacción falló después de ${maxRetries} intentos: Error desconocido`);
  }

  /**
   * Ejecutar la transacción de chat dentro de Firestore
   */
  private async runChatTransaction(
    uid: string,
    botId: string,
    data: ChatTransactionData
  ): Promise<ChatTransactionResult> {
    return await this.firebase.runTransaction(async (transaction) => {
      const now = new Date();
      const timestamp = admin.firestore.Timestamp.fromDate(now);
      
      // Referencias de documentos
      const conversationRef = this.firebase.doc(`conversations/${data.userMessage.conversationId}`);
      const userMessageRef = this.firebase.collection(`conversations/${data.userMessage.conversationId}/messages`).doc();
      
      let assistantMessageRef: admin.firestore.DocumentReference;
      let analyticsRefs: admin.firestore.DocumentReference[] = [];

      // 1. Verificar que la conversación existe y pertenece al usuario
      const conversationDoc = await transaction.get(conversationRef);
      if (!conversationDoc.exists) {
        throw new Error('Conversación no encontrada');
      }

      const conversation = conversationDoc.data();
      if (conversation?.uid !== uid) {
        throw new Error('Acceso no autorizado a la conversación');
      }

      // 2. Crear mensaje del usuario
      const userMessageData = {
        conversationId: data.userMessage.conversationId,
        uid,
        role: data.userMessage.role,
        content: data.userMessage.content,
        metadata: data.userMessage.metadata || {},
        createdAt: timestamp,
        tokenUsage: null,
        ragMetadata: null,
        llmMetadata: null,
        cost: 0,
      };

      transaction.set(userMessageRef, userMessageData);

      // 3. Crear mensaje del asistente (si existe)
      let assistantMessageId: string | undefined;
      if (data.assistantMessage) {
        assistantMessageRef = this.firebase.collection(`conversations/${data.userMessage.conversationId}/messages`).doc();
        assistantMessageId = assistantMessageRef.id;

        const assistantMessageData = {
          conversationId: data.userMessage.conversationId,
          uid,
          role: 'assistant' as const,
          content: data.assistantMessage.content,
          tokenUsage: data.assistantMessage.tokenUsage || null,
          llmMetadata: data.assistantMessage.llmMetadata || null,
          ragMetadata: data.assistantMessage.ragMetadata || null,
          cost: data.assistantMessage.cost || 0,
          metadata: {},
          createdAt: timestamp,
        };

        transaction.set(assistantMessageRef, assistantMessageData);
      }

      // 4. Actualizar métricas de conversación
      const conversationUpdates: any = {
        updatedAt: timestamp,
        'metrics.lastActivity': timestamp,
      };

      if (data.conversationMetrics.incrementMessageCount > 0) {
        conversationUpdates['metrics.messageCount'] = admin.firestore.FieldValue.increment(
          data.conversationMetrics.incrementMessageCount
        );
      }

      if (data.conversationMetrics.incrementTokens && data.conversationMetrics.incrementTokens > 0) {
        conversationUpdates['metrics.totalTokens'] = admin.firestore.FieldValue.increment(
          data.conversationMetrics.incrementTokens
        );
      }

      if (data.conversationMetrics.incrementCost && data.conversationMetrics.incrementCost > 0) {
        conversationUpdates['metrics.totalCost'] = admin.firestore.FieldValue.increment(
          data.conversationMetrics.incrementCost
        );
      }

      transaction.update(conversationRef, conversationUpdates);

      // 5. Crear eventos de analytics
      const analyticsEventIds: string[] = [];
      if (data.analytics.events.length > 0) {
        for (const eventData of data.analytics.events) {
          const analyticsRef = this.firebase.collection('analytics_events').doc();
          analyticsRefs.push(analyticsRef);
          analyticsEventIds.push(analyticsRef.id);

          const analyticsEventDoc = {
            uid,
            botId,
            conversationId: data.userMessage.conversationId,
            eventType: eventData.eventType,
            data: {
              ...eventData.data,
              userMessageId: userMessageRef.id,
              assistantMessageId: assistantMessageId,
            },
            context: eventData.context || {},
            timestamp,
          };

          transaction.set(analyticsRef, analyticsEventDoc);
        }
      }

      // Retornar resultado de la transacción
      return {
        userMessageId: userMessageRef.id,
        assistantMessageId,
        analyticsEventIds,
        conversationUpdated: true,
        executionTime: 0, // Se calculará fuera
      };
    });
  }

  /**
   * Ejecutar transacción genérica con reintentos
   */
  async executeGenericTransaction<T>(
    operation: (transaction: admin.firestore.Transaction) => Promise<T>,
    config: TransactionConfig = {}
  ): Promise<T> {
    const startTime = Date.now();
    const {
      maxRetries = 3,
      retryDelayMs = 1000,
      timeoutMs = 30000
    } = config;

    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.executeWithTimeout(
          () => this.firebase.runTransaction(operation),
          timeoutMs
        );

        this.logger.log(
          `Transacción genérica completada`,
          'TransactionService',
          { executionTime: Date.now() - startTime, attempt }
        );

        return result;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        this.logger.warn(
          `Error en transacción genérica (intento ${attempt}/${maxRetries}): ${lastError.message}`,
          'TransactionService'
        );

        if (attempt < maxRetries) {
          await this.delay(retryDelayMs * attempt);
        }
      }
    }

    if (lastError) {
      throw new Error(`Transacción falló después de ${maxRetries} intentos: ${lastError.message}`);
    }

    throw new Error(`Transacción falló después de ${maxRetries} intentos: Error desconocido`);
  }

  /**
   * Ejecutar operación con timeout
   */
  private async executeWithTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return Promise.race<T>([
      operation(),
      this.createTimeoutPromise<T>(timeoutMs)
    ]);
  }

  /**
   * Crear promesa de timeout
   */
  private createTimeoutPromise<T>(timeoutMs: number): Promise<T> {
    return new Promise<T>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Transacción excedió timeout de ${timeoutMs}ms`));
      }, timeoutMs);
    });
  }

  /**
   * Delay para retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Obtener estadísticas de transacciones (para monitoring)
   */
  async getTransactionStats(): Promise<{
    totalTransactions: number;
    successfulTransactions: number;
    failedTransactions: number;
    averageExecutionTime: number;
  }> {
    // TODO: Implementar métricas de transacciones
    // Por ahora retornar valores mock
    return {
      totalTransactions: 0,
      successfulTransactions: 0,
      failedTransactions: 0,
      averageExecutionTime: 0,
    };
  }
}