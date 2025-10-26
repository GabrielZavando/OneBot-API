import { FirebaseTimestamp } from '../../core/utils/timestamp.utils';

/**
 * Interfaces de respuesta para autenticación
 */

/**
 * Usuario para respuestas de API
 */
export interface UserResponse {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  photoURL?: string;
  role: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  createdBy?: string;
  updatedBy?: string;
  lastLoginAt?: string; // ISO string
  loginCount?: number;
}

/**
 * Respuesta de login exitoso
 */
export interface LoginResponse {
  user: UserResponse;
  token: string;
  expiresAt: string; // ISO string
  refreshToken?: string;
  loginTime: string; // ISO string
  tokenType: 'firebase' | 'widget' | 'api_key';
}

/**
 * Respuesta de validación de token
 */
export interface TokenValidationResponse {
  valid: boolean;
  user?: UserResponse;
  expiresAt?: string; // ISO string
  needsRefresh?: boolean;
  timeUntilExpiry?: number; // en minutos
}

/**
 * Respuesta de refresh token
 */
export interface RefreshTokenResponse {
  token: string;
  expiresAt: string; // ISO string
  user: UserResponse;
}

/**
 * Respuesta de actualización de perfil
 */
export interface UpdateProfileResponse {
  user: UserResponse;
  message: string;
  updatedFields: string[];
}

/**
 * Respuesta de logout
 */
export interface LogoutResponse {
  message: string;
  logoutTime: string; // ISO string
}