import * as admin from 'firebase-admin';

export interface Conversation {
  id: string;
  uid: string;
  botId?: string;
  title?: string;
  metrics: {
    messageCount: number;
    totalTokens: number;
    totalCost: number;
    lastActivity: admin.firestore.Timestamp | Date;
  };
  metadata?: Record<string, any>;
  createdAt: admin.firestore.Timestamp | Date;
  updatedAt: admin.firestore.Timestamp | Date;
}

export interface Message {
  id: string;
  conversationId: string;
  uid: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  ragMetadata?: {
    usedRag: boolean;
    documentsUsed?: number;
    retrievalTime?: number;
    ragDecisionReason?: string;
    sources?: string[];
  };
  llmMetadata?: {
    provider: string;
    model: string;
    temperature?: number;
    executionTime: number;
    finishReason?: string;
  };
  cost?: number;
  metadata?: Record<string, any>;
  createdAt: admin.firestore.Timestamp | Date;
}

export interface ConversationMetrics {
  messageCount: number;
  totalTokens: number;
  totalCost: number;
  lastActivity: admin.firestore.Timestamp | Date;
}
