import { RagPolicy, RetrievalStrategy } from '../../core/constants';

/**
 * Gates de control para RAG Policy
 */
export interface RagGateConfig {
  /** Longitud mínima de consulta para activar RAG */
  minChars?: number;
  
  /** Habilitar detección de small talk */
  smallTalkDetection?: boolean;
  
  /** Score mínimo para considerar documentos relevantes */
  minScore?: number;
  
  /** Número mínimo de documentos que deben superar el umbral */
  thresholdCount?: number;
}

/**
 * Política RAG para determinar cuándo usar retrieval
 */
export interface RagPolicyConfig {
  /** Modo de política: always, auto, never */
  policy: RagPolicy;
  
  /** Configuración de gates de control */
  gates?: RagGateConfig;
  
  /** Usar LLM si RAG no está disponible o falla */
  fallbackToLlm?: boolean;
  
  /** @deprecated Usar gates.minChars en su lugar */
  minQueryLength?: number;
  
  /** @deprecated Usar gates.smallTalkDetection en su lugar */
  smallTalkDetection?: boolean;
}

/**
 * Configuración de retrieval
 */
export interface RetrievalConfig {
  strategy: RetrievalStrategy;
  topK: number;
  scoreThreshold: number;
  diversityLambda?: number; // Para MMR
  filters?: Record<string, any>;
}

/**
 * Documento recuperado
 */
export interface RetrievedDocument {
  id: string;
  content: string;
  metadata: Record<string, any>;
  score: number;
  source?: string;
}

/**
 * Resultado de retrieval
 */
export interface RetrievalResult {
  documents: RetrievedDocument[];
  query: string;
  strategy: RetrievalStrategy;
  totalDocuments: number;
  executionTime: number;
}

/**
 * Contexto construido para LLM
 */
export interface RagContext {
  query: string;
  documents: RetrievedDocument[];
  contextText: string;
  sources: string[];
  retrievalMetadata: {
    totalDocuments: number;
    strategy: RetrievalStrategy;
    executionTime: number;
  };
}

/**
 * Request para RAG
 */
export interface RagRequest {
  query: string;
  botId: string;
  userId?: string;
  sessionId?: string;
  ragPolicy?: RagPolicyConfig;
  retrievalConfig?: RetrievalConfig;
}

/**
 * Respuesta completa de RAG
 */
export interface RagResponse {
  answer: string;
  context?: RagContext;
  usedRag: boolean;
  ragDecisionReason?: string;
  metadata: {
    executionTime: number;
    tokenUsage?: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
  };
}