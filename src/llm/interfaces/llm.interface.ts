import { LlmProvider } from '../../core/constants';

/**
 * Configuración base para un provider LLM
 */
export interface LlmConfig {
  provider: LlmProvider;
  model: string;
  apiKey?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  presencePenalty?: number;
  frequencyPenalty?: number;
  systemPrompt?: string;
  [key: string]: any;
}

/**
 * Mensaje de chat
 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  name?: string;
}

/**
 * Request para completación de chat
 */
export interface ChatCompletionRequest {
  messages: ChatMessage[];
  config: LlmConfig;
  stream?: boolean;
  context?: string; // Contexto RAG opcional
}

/**
 * Respuesta de completación de chat
 */
export interface ChatCompletionResponse {
  id: string;
  content: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls';
  timestamp: string;
}

/**
 * Chunk de streaming
 */
export interface ChatCompletionChunk {
  id: string;
  content: string;
  finishReason?: 'stop' | 'length' | 'content_filter';
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Interfaz base para providers LLM
 */
export interface LlmProviderInterface {
  readonly provider: LlmProvider;
  
  /**
   * Completación de chat simple
   */
  chatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse>;
  
  /**
   * Completación de chat con streaming
   */
  chatCompletionStream(request: ChatCompletionRequest): AsyncIterable<ChatCompletionChunk>;
  
  /**
   * Verificar si el provider está disponible
   */
  isAvailable(): Promise<boolean>;
  
  /**
   * Validar configuración del provider
   */
  validateConfig(config: LlmConfig): boolean;
}