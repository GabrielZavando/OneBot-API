import { FirebaseTimestamp } from '../../core/utils/timestamp.utils';
import { LlmProvider, VectorstoreProvider, WidgetTheme } from '../../core/constants';

/**
 * Interfaces de respuesta para la API
 * Estas interfaces definen la estructura de los datos que se devuelven al cliente
 */

/**
 * Perfil base de respuesta
 */
export interface ProfileResponse {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  isActive: boolean;
  createdAt: string; // ISO string para API
  updatedAt: string; // ISO string para API
  createdBy: string;
  updatedBy?: string;
}

/**
 * Perfil LLM de respuesta
 */
export interface LlmProfileResponse extends ProfileResponse {
  type: 'llm';
  provider: LlmProvider;
  model: string;
  hasApiKey: boolean; // Indicador de si tiene API key configurada
  config: {
    maxTokens?: number;
    temperature?: number;
    topP?: number;
    topK?: number;
    presencePenalty?: number;
    frequencyPenalty?: number;
    systemPrompt?: string;
  };
}

/**
 * Perfil Vectorstore de respuesta
 */
export interface VectorstoreProfileResponse extends ProfileResponse {
  type: 'vectorstore';
  provider: VectorstoreProvider;
  hasApiKey: boolean; // Indicador de si tiene API key configurada
  config: {
    url?: string;
    collectionName?: string;
    dimensions?: number;
    metric?: 'cosine' | 'euclidean' | 'dot';
    topK?: number;
    scoreThreshold?: number;
  };
}

/**
 * Perfil UI de respuesta
 */
export interface UiProfileResponse extends ProfileResponse {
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
  };
}

/**
 * Union type para respuestas de perfiles
 */
export type ProfileResponseType = LlmProfileResponse | VectorstoreProfileResponse | UiProfileResponse;

/**
 * Respuesta paginada de perfiles
 */
export interface ProfilesListResponse {
  profiles: ProfileResponseType[];
  limit: number;
  hasMore: boolean;
  nextCursor?: string;
}

/**
 * Respuesta de creación de perfil
 */
export interface CreateProfileResponse {
  profile: ProfileResponseType;
  message: string;
}

/**
 * Respuesta de actualización de perfil
 */
export interface UpdateProfileResponse {
  profile: ProfileResponseType;
  message: string;
  updatedFields: string[];
}