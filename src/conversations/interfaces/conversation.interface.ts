export interface Conversation {
  id: string;
  uid: string; // user id (owner)
  botId?: string;
  title?: string;
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, any>;
}

export interface Message {
  id: string;
  conversationId: string;
  uid: string; // author uid
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
  metadata?: Record<string, any>;
}
