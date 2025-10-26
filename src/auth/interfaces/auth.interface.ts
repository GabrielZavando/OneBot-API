import { Role } from '../../core/constants';
import { FirebaseTimestamp } from '../../core/utils/timestamp.utils';

/**
 * Tipos de tokens soportados
 */
export enum TokenType {
  FIREBASE = 'firebase',
  WIDGET = 'widget',
  API_KEY = 'api_key',
}

/**
 * Alcances disponibles para tokens de widget
 */
export enum WidgetScope {
  CHAT_SEND = 'chat:send',
  CHAT_HISTORY = 'chat:history',
  CONVERSATION_CREATE = 'conversation:create',
  PROFILE_READ = 'profile:read',
}

/**
 * Usuario autenticado base
 */
export interface AuthenticatedUser {
  uid: string;
  type: TokenType;
  role: Role;
  metadata?: Record<string, any>;
}

/**
 * Usuario de Firebase
 */
export interface FirebaseUser extends AuthenticatedUser {
  type: TokenType.FIREBASE;
  email?: string;
  emailVerified: boolean;
  displayName?: string;
  customClaims?: Record<string, any>;
}

/**
 * Usuario de widget (anónimo con alcance limitado)
 */
export interface WidgetUser extends AuthenticatedUser {
  type: TokenType.WIDGET;
  botId: string;
  sessionId: string;
  scopes: WidgetScope[];
  expiresAt: Date;
  origin?: string;
}

/**
 * Usuario con API Key
 */
export interface ApiKeyUser extends AuthenticatedUser {
  type: TokenType.API_KEY;
  keyId: string;
  name: string;
  apiScopes: string[]; // Renombrado para evitar conflicto
  rateLimit?: {
    requestsPerMinute: number;
    requestsPerHour: number;
  };
}

/**
 * Union type para todos los tipos de usuario
 */
export type User = FirebaseUser | WidgetUser | ApiKeyUser;

/**
 * Configuración avanzada de autorización para endpoints
 */
export interface AuthConfig {
  roles?: Role[];
  scopes?: WidgetScope[];
  ownership?: {
    resourceType: string;
    paramName?: string;
  };
  custom?: {
    checkRateLimit?: boolean;
    checkOrigin?: boolean;
    checkBotActive?: boolean;
  };
}

/**
 * Opciones para el decorador @Auth
 */
export interface AuthOptions {
  roles?: Role[];
  scopes?: WidgetScope[];
  ownership?: string | {
    resourceType: string;
    paramName?: string;
  };
  custom?: {
    checkRateLimit?: boolean;
    checkOrigin?: boolean;
    checkBotActive?: boolean;
  };
}

/**
 * Payload para tokens de widget
 */
export interface WidgetTokenPayload {
  type: 'widget';
  botId: string;
  sessionId: string;
  scopes: WidgetScope[];
  origin?: string;
  iat: number;
  exp: number;
}

/**
 * Configuración de autenticación y autorización
 */
export interface AuthConfig {
  /** Roles requeridos (ANY de estos roles es suficiente) */
  roles?: Role[];
  
  /** Alcances requeridos para tokens de widget */
  scopes?: WidgetScope[];
  
  /** Configuración de ownership de recursos */
  ownership?: {
    resourceType: string;
    paramName?: string;
  };
  
  /** Permitir usuarios anónimos (solo widgets) */
  allowAnonymous?: boolean;
  
  /** Requerir email verificado para usuarios Firebase */
  requireEmailVerified?: boolean;
  
  /** Validaciones personalizadas */
  custom?: {
    checkRateLimit?: boolean;
    checkOrigin?: boolean;
    checkBotActive?: boolean;
  };
}

/**
 * Resultado de verificación de permisos
 */
export interface AuthorizationResult {
  allowed: boolean;
  reason?: string;
  missingRoles?: Role[];
  missingScopes?: WidgetScope[];
  failedChecks?: string[];
}

/**
 * Contexto de auditoría para logging
 */
export interface AuditContext {
  endpoint: string;
  method: string;
  userAgent?: string;
  ip?: string;
  timestamp: Date;
  duration?: number;
  result: 'granted' | 'denied';
  reason?: string;
}

/**
 * Usuario almacenado en Firestore
 */
export interface UserDocument {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  photoURL?: string | null;
  provider: string;
  role: string;
  createdAt: FirebaseTimestamp;
  updatedAt: FirebaseTimestamp;
  createdBy?: string; // Para usuarios creados por admin
  updatedBy?: string; // UID del usuario que actualizó el perfil
  lastLoginAt?: FirebaseTimestamp;
  loginCount?: number;
}

/**
 * Datos de usuario para respuestas de API
 */
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  photoURL?: string | null;
  role: string;
  createdAt: FirebaseTimestamp;
  updatedAt: FirebaseTimestamp;
}

/**
 * Función helper para obtener la URL de la imagen de perfil con valor por defecto
 */
export function getProfileImageUrl(photoURL?: string | null): string {
  return photoURL || 'https://mentorlab.cl/wp-content/uploads/2025/09/hacker.png';
}

/**
 * Respuesta de login exitoso
 */
export interface LoginResponse {
  user: UserProfile;
  token: string;
  expiresAt: Date;
  refreshToken?: string;
}

/**
 * Respuesta de validación de token
 */
export interface TokenValidationResponse {
  valid: boolean;
  user?: UserProfile;
  expiresAt?: Date;
  needsRefresh?: boolean;
}

/**
 * Respuesta de refresh token
 */
export interface RefreshTokenResponse {
  token: string;
  expiresAt: Date;
  user: UserProfile;
}