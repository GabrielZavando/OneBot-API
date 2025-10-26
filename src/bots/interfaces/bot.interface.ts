import * as admin from 'firebase-admin';

/**
 * Interfaz para un Bot
 */
export interface Bot {
  id: string; // UUID generado por el backend
  name: string;
  description?: string;
  ownerId: string; // ID de Firebase Auth
  
  // Referencias a perfiles (UUIDs)
  llmProfileId?: string;
  vectorstoreProfileId?: string;
  uiProfileId?: string;
  
  // Configuración
  useVectorstore: boolean;
  isActive: boolean;
  settings?: Record<string, any>;
  
  // Metadata
  createdAt: admin.firestore.Timestamp | Date;
  updatedAt: admin.firestore.Timestamp | Date;
}

/**
 * Configuración de orquestación del bot
 */
export interface BotOrchestration {
  botId: string;
  llmConfig?: any;
  vectorstoreConfig?: any;
  uiConfig?: any;
  ragPolicy?: 'always' | 'auto' | 'never';
}