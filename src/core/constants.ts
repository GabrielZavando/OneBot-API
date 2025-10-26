// Constantes y tipos compartidos para autenticación/autorización

export const AUTH_CONFIG_KEY = 'auth:config';

export const ROLES = {
  User: 'user_rol',
  Editor: 'edit_rol',
  Admin: 'admin_rol',
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];

/**
 * Configuración de autenticación y autorización
 */
export interface AuthConfig {
  /** Roles requeridos (ANY de estos roles es suficiente) */
  roles?: Role[];
  
  /** Configuración de ownership de recursos */
  ownership?: {
    resourceType: string;
    paramName?: string;
  };
}

// Constantes para LLM
export const LLM_PROVIDERS = {
  OPENAI: 'openai',
  ANTHROPIC: 'anthropic',
  GOOGLE: 'google',
  GEMINI: 'gemini',
} as const;

export type LlmProvider = typeof LLM_PROVIDERS[keyof typeof LLM_PROVIDERS];

// Constantes para Vectorstore
export const VECTORSTORE_PROVIDERS = {
  QDRANT: 'qdrant',
  PINECONE: 'pinecone',
  WEAVIATE: 'weaviate',
} as const;

export type VectorstoreProvider = typeof VECTORSTORE_PROVIDERS[keyof typeof VECTORSTORE_PROVIDERS];

// Constantes para RAG
export const RAG_POLICIES = {
  ALWAYS: 'always',
  AUTO: 'auto',
  NEVER: 'never',
} as const;

export type RagPolicy = typeof RAG_POLICIES[keyof typeof RAG_POLICIES];

// Gates de control para RAG Policy
export const RAG_GATES = {
  MIN_CHARS: 'min_chars',
  SMALL_TALK: 'small_talk',
  MIN_SCORE: 'min_score',
  THRESHOLD_COUNT: 'threshold_count',
} as const;

export type RagGate = typeof RAG_GATES[keyof typeof RAG_GATES];

// Configuraciones por defecto para RAG Gates
export const RAG_GATE_DEFAULTS = {
  MIN_CHARS: 3,
  MIN_SCORE: 0.7,
  THRESHOLD_COUNT: 2,
  SMALL_TALK_ENABLED: true,
} as const;

// Constantes para retrieval
export const RETRIEVAL_STRATEGIES = {
  SIMILARITY: 'similarity',
  MMR: 'mmr', // Maximal Marginal Relevance
  HYBRID: 'hybrid',
} as const;

export type RetrievalStrategy = typeof RETRIEVAL_STRATEGIES[keyof typeof RETRIEVAL_STRATEGIES];

// Constantes para análisis
export const ANALYTICS_PERIODS = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
} as const;

export type AnalyticsPeriod = typeof ANALYTICS_PERIODS[keyof typeof ANALYTICS_PERIODS];

// Constantes para el widget
export const WIDGET_THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
  AUTO: 'auto',
} as const;

export type WidgetTheme = typeof WIDGET_THEMES[keyof typeof WIDGET_THEMES];

// Configuración de límites por defecto
export const DEFAULT_LIMITS = {
  MAX_MESSAGE_LENGTH: 2000,
  MAX_CONTEXT_LENGTH: 8000,
  MAX_RESULTS: 10,
  MIN_QUERY_LENGTH: 3,
  DEFAULT_TOP_K: 5,
  DEFAULT_SCORE_THRESHOLD: 0.7,
} as const;

// Estados de conversación
export const CONVERSATION_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  ARCHIVED: 'archived',
} as const;

export type ConversationStatus = typeof CONVERSATION_STATUS[keyof typeof CONVERSATION_STATUS];

// Estados de mensajes
export const MESSAGE_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;

export type MessageStatus = typeof MESSAGE_STATUS[keyof typeof MESSAGE_STATUS];