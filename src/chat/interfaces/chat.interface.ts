import { ChatCompletionResponse } from '../../llm/interfaces/llm.interface';
import { RagContext } from '../../knowledge/interfaces/rag.interface';

// Extraer el tipo de usage
type LlmTokenUsage = ChatCompletionResponse['usage'];

/**
 * Request para procesar mensaje de chat
 */
export interface ChatMessageRequest {
  /** ID del bot que procesará el mensaje */
  botId: string;
  
  /** ID de la conversación (opcional, se creará una nueva si no existe) */
  conversationId?: string;
  
  /** Contenido del mensaje del usuario */
  message: string;
  
  /** Contexto adicional del mensaje */
  context?: {
    userAgent?: string;
    ip?: string;
    sessionId?: string;
    metadata?: Record<string, any>;
  };
  
  /** Configuraciones override para este mensaje específico */
  overrides?: {
    useRag?: boolean;
    llmConfig?: any;
    ragPolicy?: any;
  };
}

/**
 * Respuesta del procesamiento de chat
 */
export interface ChatMessageResponse {
  /** ID de la conversación */
  conversationId: string;
  
  /** ID del mensaje del usuario */
  userMessageId: string;
  
  /** ID del mensaje del asistente */
  assistantMessageId: string;
  
  /** Respuesta generada */
  response: string;
  
  /** Si se usó RAG o no */
  usedRag: boolean;
  
  /** Contexto RAG usado (si aplica) */
  ragContext?: RagContext;
  
    /** Métricas de rendimiento */
  metrics: {
    /** Tiempo total de procesamiento */
    totalTime: number;
    
    /** Tiempo de recuperación de configuración del bot */
    botRetrievalTime?: number;
    
    /** Tiempo de decisión RAG */
    ragDecisionTime?: number;
    
    /** Tiempo de ejecución RAG */
    ragExecutionTime?: number;
    
    /** Tiempo de ejecución LLM */
    llmTime: number;
    
    /** Tiempo de transacción atómica */
    transactionTime?: number;
    
    /** Tiempo de RAG (legacy, para compatibilidad) */
    ragTime?: number;
    
    /** Uso de tokens */
    tokenUsage: LlmTokenUsage;
    
    /** Tokens usados (suma simplificada) */
    tokensUsed?: number;
    
    /** Costo estimado */
    estimatedCost: number;
  };
  
  /** Metadata adicional */
  metadata: {
    /** Razón de la decisión RAG */
    ragDecisionReason?: string;
    
    /** Número de documentos recuperados */
    documentsRetrieved?: number;
    
    /** Proveedor LLM usado */
    llmProvider: string;
    
    /** Modelo LLM usado */
    llmModel: string;
  };
}

/**
 * Request para streaming de chat
 */
export interface ChatStreamRequest extends ChatMessageRequest {
  /** Si se debe streamear la respuesta */
  stream: true;
}

/**
 * Chunk de respuesta streaming
 */
export interface ChatStreamChunk {
  /** Tipo de chunk */
  type: 'start' | 'content' | 'rag_context' | 'metrics' | 'end' | 'error';
  
  /** Contenido del chunk (para type: 'content') */
  content?: string;
  
  /** Contexto RAG (para type: 'rag_context') */
  ragContext?: RagContext;
  
  /** Métricas finales (para type: 'metrics') */
  metrics?: ChatMessageResponse['metrics'];
  
  /** Error (para type: 'error') */
  error?: {
    message: string;
    code?: string;
  };
  
  /** Si es el último chunk */
  done?: boolean;
}

/**
 * Configuración de chat para un bot
 */
export interface ChatBotConfig {
  /** Configuración del bot */
  bot: {
    id: string;
    name: string;
    systemPrompt: string;
    useVectorstore: boolean;
  };
  
  /** Perfil LLM resuelto */
  llmProfile: {
    id: string;
    provider: string;
    config: any;
    apiKeyHash: string;
  };
  
  /** Perfil de vectorstore resuelto (si aplica) */
  vectorstoreProfile?: {
    id: string;
    provider: string;
    config: any;
    ragPolicy: any;
  };
  
  /** Perfil UI resuelto */
  uiProfile: {
    id: string;
    theme: any;
    settings: any;
  };
}

/**
 * Métricas internas del procesamiento
 */
export interface ChatProcessingMetrics {
  startTime: number;
  botRetrievalTime?: number;
  ragDecisionTime?: number;
  ragExecutionTime?: number;
  llmTime?: number;
  persistenceTime?: number;
  analyticsTime?: number;
  transactionTime?: number; // Tiempo de transacción atómica
  totalTime?: number;
}