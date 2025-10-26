/**
 * Interfaces para logging estructurado con trazabilidad y métricas
 */

/**
 * Contexto base para todos los logs
 */
export interface LogContext {
  /** ID único de request para trazabilidad */
  requestId?: string;
  
  /** ID del bot involucrado */
  botId?: string;
  
  /** ID de conversación */
  conversationId?: string;
  
  /** ID del usuario */
  userId?: string;
  
  /** Timestamp del evento */
  timestamp: string;
  
  /** Contexto adicional específico */
  [key: string]: any;
}

/**
 * Métricas de performance para logging
 */
export interface PerformanceMetrics {
  /** Tiempo total de operación en ms */
  totalTime: number;
  
  /** Tiempo de retrieval de bot en ms */
  botRetrievalTime?: number;
  
  /** Tiempo de decisión RAG en ms */
  ragDecisionTime?: number;
  
  /** Tiempo de ejecución RAG en ms */
  ragExecutionTime?: number;
  
  /** Tiempo de LLM en ms */
  llmTime?: number;
  
  /** Tiempo de persistencia en ms */
  persistenceTime?: number;
  
  /** Tiempo de transacción en ms */
  transactionTime?: number;
  
  /** Tiempo de analytics en ms */
  analyticsTime?: number;
}

/**
 * Información específica de RAG para logging
 */
export interface RagLogData {
  /** Si se usó RAG o no */
  usedRag: boolean;
  
  /** Razón de la decisión RAG */
  ragDecisionReason?: string;
  
  /** Resultados de gates de RAG */
  ragGates?: Record<string, boolean>;
  
  /** Número de documentos recuperados */
  documentsRetrieved?: number;
  
  /** Scores de documentos */
  documentScores?: number[];
  
  /** Score promedio */
  averageScore?: number;
  
  /** Score máximo */
  maxScore?: number;
  
  /** Número de documentos que pasaron el umbral */
  documentsAboveThreshold?: number;
  
  /** Estrategia de retrieval usada */
  retrievalStrategy?: string;
  
  /** Query procesada */
  processedQuery?: string;
}

/**
 * Información de LLM para logging
 */
export interface LlmLogData {
  /** Proveedor usado */
  provider: string;
  
  /** Modelo usado */
  model: string;
  
  /** Tokens de prompt */
  promptTokens: number;
  
  /** Tokens de completion */
  completionTokens: number;
  
  /** Total de tokens */
  totalTokens: number;
  
  /** Costo estimado */
  estimatedCost?: number;
  
  /** Configuración usada */
  config?: {
    temperature?: number;
    maxTokens?: number;
    topP?: number;
  };
}

/**
 * Log estructurado completo para operaciones de chat
 */
export interface ChatLogEntry extends LogContext {
  /** Tipo de operación */
  operation: 'chat_message' | 'chat_stream' | 'chat_transaction' | 'started' | 'completed' | 'error';
  
  /** Nivel del log */
  level: 'info' | 'warn' | 'error' | 'debug';
  
  /** Mensaje principal */
  message: string;
  
  /** Métricas de performance */
  metrics: PerformanceMetrics;
  
  /** Datos de RAG */
  rag?: RagLogData;
  
  /** Datos de LLM */
  llm?: LlmLogData;
  
  /** Metadatos adicionales */
  metadata?: {
    /** User agent del cliente */
    userAgent?: string;
    
    /** IP del cliente (redactada) */
    clientIp?: string;
    
    /** Longitud del mensaje del usuario */
    messageLength?: number;
    
    /** Longitud de la respuesta */
    responseLength?: number;
    
    /** Si fue exitoso */
    success?: boolean;
    
    /** Código de error si aplica */
    errorCode?: string;
    
    /** Mensaje de error redactado */
    errorMessage?: string;
    
    /** Tipo de error */
    errorType?: string;
    
    /** Contexto adicional */
    [key: string]: any;
  };
}

/**
 * Configuración para redacción de PII
 */
export interface PiiRedactionConfig {
  /** Redactar emails */
  redactEmails: boolean;
  
  /** Redactar teléfonos */
  redactPhones: boolean;
  
  /** Redactar números de tarjeta de crédito */
  redactCreditCards: boolean;
  
  /** Redactar nombres (heurística) */
  redactNames: boolean;
  
  /** Redactar direcciones IP */
  redactIps: boolean;
  
  /** Patrones personalizados para redactar */
  customPatterns?: Array<{
    pattern: RegExp;
    replacement: string;
  }>;
  
  /** Caracteres de reemplazo */
  replacementChar: string;
  
  /** Conservar parcialmente (ej: em***@example.com) */
  partialRedaction: boolean;
}

/**
 * Tipos de log estructurado disponibles
 */
export type LogType = 
  | 'chat_operation' 
  | 'rag_decision' 
  | 'rag_execution'
  | 'llm_request' 
  | 'llm_response'
  | 'performance' 
  | 'error'
  | 'http_request'
  | 'http_response'
  | 'performance_warning'
  | 'analytics'
  | 'transaction';

/**
 * Entry de log genérico estructurado
 */
export interface StructuredLogEntry extends LogContext {
  /** Tipo de log */
  type: LogType;
  
  /** Nivel del log */
  level: 'info' | 'warn' | 'error' | 'debug' | 'verbose';
  
  /** Mensaje principal */
  message: string;
  
  /** Datos específicos del tipo de log */
  data?: any;
  
  /** Error si aplica */
  error?: {
    name: string;
    message: string;
    stack?: string;
    code?: string;
  };
}