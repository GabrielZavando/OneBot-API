import * as admin from 'firebase-admin';

/**
 * Métricas diarias agregadas
 */
export interface DailyMetrics {
  id: string;
  date: string; // YYYY-MM-DD
  uid: string;
  botId?: string;
  
  // Métricas de conversaciones
  conversations: {
    total: number;
    new: number;
    active: number;
    completed: number;
  };
  
  // Métricas de mensajes
  messages: {
    total: number;
    user: number;
    assistant: number;
    system: number;
  };
  
  // Métricas de tokens
  tokens: {
    total: number;
    prompt: number;
    completion: number;
  };
  
  // Métricas de costos
  costs: {
    total: number;
    llm: number;
    vectorstore: number;
    other: number;
  };
  
  // Métricas de RAG
  rag: {
    queries: number;
    hits: number;
    misses: number;
    documentsRetrieved: number;
    avgRetrievalTime: number;
  };
  
  // Métricas de rendimiento
  performance: {
    avgResponseTime: number;
    totalRequests: number;
    errorRate: number;
  };
  
  // Timestamps
  createdAt: admin.firestore.Timestamp | Date;
  updatedAt: admin.firestore.Timestamp | Date;
}

/**
 * Métricas mensuales agregadas
 */
export interface MonthlyMetrics {
  id: string;
  month: string; // YYYY-MM
  uid: string;
  botId?: string;
  
  // Resumen del mes
  summary: {
    totalDays: number;
    activeDays: number;
    conversations: number;
    messages: number;
    tokens: number;
    cost: number;
  };
  
  // Promedios diarios
  daily: {
    avgConversations: number;
    avgMessages: number;
    avgTokens: number;
    avgCost: number;
    avgResponseTime: number;
  };
  
  // Picos y tendencias
  peaks: {
    maxConversationsDay: string;
    maxMessagesDay: string;
    maxCostDay: string;
    maxConversations: number;
    maxMessages: number;
    maxCost: number;
  };
  
  // RAG performance del mes
  ragPerformance: {
    totalQueries: number;
    successRate: number;
    avgDocumentsPerQuery: number;
    avgRetrievalTime: number;
  };
  
  // Proveedores LLM utilizados
  llmProviders: Record<string, {
    requests: number;
    tokens: number;
    cost: number;
  }>;
  
  // Timestamps
  createdAt: admin.firestore.Timestamp | Date;
  updatedAt: admin.firestore.Timestamp | Date;
}

/**
 * Evento de analytics en tiempo real
 */
export interface AnalyticsEvent {
  id?: string;
  uid: string;
  botId?: string;
  conversationId?: string;
  
  // Tipo de evento
  eventType: 'conversation_started' | 'message_sent' | 'rag_query' | 'llm_request' | 'error' | 'widget_loaded';
  
  // Datos del evento
  data: {
    // Información del mensaje/request
    messageId?: string;
    role?: 'user' | 'assistant' | 'system';
    
    // Métricas del evento
    tokenUsage?: {
      prompt: number;
      completion: number;
      total: number;
    };
    
    cost?: number;
    responseTime?: number;
    
    // Datos de RAG
    ragData?: {
      query: string;
      documentsFound: number;
      retrievalTime: number;
      success: boolean;
    };
    
    // Datos de LLM
    llmData?: {
      provider: string;
      model: string;
      temperature?: number;
      success: boolean;
      error?: string;
    };
    
    // Datos del widget
    widgetData?: {
      configId?: string;
      userAgent?: string;
      referrer?: string;
      screenSize?: string;
    };
    
    // Metadata adicional
    metadata?: Record<string, any>;
  };
  
  // Contexto del evento
  context: {
    userAgent?: string;
    ip?: string;
    country?: string;
    city?: string;
    device?: 'desktop' | 'mobile' | 'tablet';
  };
  
  // Timestamp
  timestamp: admin.firestore.Timestamp | Date;
}

/**
 * Resumen de analytics para dashboard
 */
export interface AnalyticsSummary {
  period: 'today' | 'week' | 'month' | 'year';
  uid: string;
  botId?: string;
  
  // Métricas principales
  overview: {
    conversations: number;
    messages: number;
    tokens: number;
    cost: number;
    avgResponseTime: number;
  };
  
  // Tendencias (comparación con período anterior)
  trends: {
    conversations: number; // % de cambio
    messages: number;
    tokens: number;
    cost: number;
    responseTime: number;
  };
  
  // Top performers
  topDays: Array<{
    date: string;
    conversations: number;
    messages: number;
  }>;
  
  // Distribución por horas (para hoy/semana)
  hourlyDistribution: Array<{
    hour: number;
    conversations: number;
    messages: number;
  }>;
  
  // RAG performance
  ragPerformance: {
    totalQueries: number;
    successRate: number;
    avgDocuments: number;
    avgTime: number;
  };
  
  // Errores y alertas
  alerts: Array<{
    type: 'high_cost' | 'slow_response' | 'error_rate' | 'low_success_rate';
    severity: 'low' | 'medium' | 'high';
    message: string;
    value: number;
    threshold: number;
  }>;
}

/**
 * Configuración de alertas
 */
export interface AlertConfig {
  id: string;
  uid: string;
  botId?: string;
  
  name: string;
  enabled: boolean;
  
  // Condiciones
  conditions: {
    metric: 'cost' | 'response_time' | 'error_rate' | 'token_usage';
    operator: '>' | '<' | '>=' | '<=' | '==';
    threshold: number;
    period: 'hour' | 'day' | 'week' | 'month';
  };
  
  // Acciones
  actions: {
    email?: string;
    webhook?: string;
    slack?: string;
  };
  
  // Estado
  lastTriggered?: admin.firestore.Timestamp | Date;
  triggerCount: number;
  
  // Timestamps
  createdAt: admin.firestore.Timestamp | Date;
  updatedAt: admin.firestore.Timestamp | Date;
}