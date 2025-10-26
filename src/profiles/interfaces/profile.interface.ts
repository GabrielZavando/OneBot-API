import * as admin from 'firebase-admin';
import { LlmProvider, VectorstoreProvider, WidgetTheme } from '../../core/constants';
import { FirebaseTimestamp } from '../../core/utils/timestamp.utils';

/**
 * Perfil base
 */
export interface BaseProfile {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  isActive: boolean;
  createdAt: FirebaseTimestamp;
  updatedAt: FirebaseTimestamp;
  createdBy: string; // UID del usuario que creó el perfil
  updatedBy?: string; // UID del usuario que actualizó el perfil
}

/**
 * Perfil de LLM
 */
export interface LlmProfile extends BaseProfile {
  type: 'llm';
  provider: LlmProvider;
  model: string;
  apiKey?: string; // Cifrada
  config: {
    maxTokens?: number;
    temperature?: number;
    topP?: number;
    topK?: number;
    presencePenalty?: number;
    frequencyPenalty?: number;
    systemPrompt?: string;
    [key: string]: any;
  };
}

/**
 * Perfil de Vectorstore
 */
export interface VectorstoreProfile extends BaseProfile {
  type: 'vectorstore';
  provider: VectorstoreProvider;
  config: {
    url?: string;
    apiKey?: string; // Cifrada
    collectionName?: string;
    dimensions?: number;
    metric?: 'cosine' | 'euclidean' | 'dot';
    topK?: number;
    scoreThreshold?: number;
    [key: string]: any;
  };
}

/**
 * Perfil de UI/Widget
 */
export interface UiProfile extends BaseProfile {
  type: 'ui';
  config: {
    theme: WidgetTheme;
    primaryColor?: string;
    backgroundColor?: string;
    fontFamily?: string;
    borderRadius?: number;
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    size?: 'small' | 'medium' | 'large';
    welcomeMessage?: string;
    placeholder?: string;
    enableTyping?: boolean;
    enableSound?: boolean;
    customCss?: string;
    [key: string]: any;
  };
}

/**
 * Union type para todos los perfiles
 */
export type Profile = LlmProfile | VectorstoreProfile | UiProfile;