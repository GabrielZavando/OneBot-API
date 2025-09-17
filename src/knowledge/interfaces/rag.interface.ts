import { RagPolicy, RetrievalStrategy } from '../../core/constants';

/**
 * Política RAG para determinar cuándo usar retrieval
 */
export interface RagPolicyConfig {
  policy: RagPolicy;
  minQueryLength?: number;
  smallTalkDetection?: boolean;
  fallbackToLlm?: boolean;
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