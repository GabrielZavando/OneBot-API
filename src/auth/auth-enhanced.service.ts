import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from '../firebase/firebase.service';
import { LoggerService } from '../core/utils/logger.service';
import { WidgetTokenService } from './services/widget-token.service';
import { ROLES, Role as AppRole } from '../core/constants';
import { 
  User, 
  FirebaseUser, 
  WidgetUser, 
  ApiKeyUser, 
  TokenType,
  WidgetScope 
} from './interfaces/auth.interface';
import * as crypto from 'crypto';

/**
 * Auth Service - Manejo completo de autenticación y autorización
 * 
 * Responsabilidades:
 * - Verificar y validar todos los tipos de token (Firebase, Widget, API Key)
 * - Mapear custom claims a roles de aplicación
 * - Sincronizar usuarios en Firestore
 * - Manejar ownership y permisos granulares
 * - Generar tokens seguros para widgets
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly firebaseService: FirebaseService,
    private readonly loggerService: LoggerService,
    private readonly widgetTokenService: WidgetTokenService,
  ) {}

  /**
   * Validar cualquier tipo de token y retornar usuario tipado
   */
  async validateToken(token: string): Promise<User> {
    if (!token) {
      throw new UnauthorizedException('Token requerido');
    }

    // Detectar tipo de token por formato/contenido
    const tokenType = this.detectTokenType(token);
    
    switch (tokenType) {
      case TokenType.FIREBASE:
        return await this.validateFirebaseToken(token);
      
      case TokenType.WIDGET:
        return await this.widgetTokenService.verifyWidgetToken(token);
      
      case TokenType.API_KEY:
        return await this.validateApiKey(token);
      
      default:
        throw new UnauthorizedException('Tipo de token no reconocido');
    }
  }

  /**
   * Validar token de Firebase y retornar usuario Firebase
   */
  async validateFirebaseToken(token: string): Promise<FirebaseUser> {
    try {
      const decodedToken = await this.firebaseService.verifyIdToken(token);
      
      // Obtener información adicional del usuario
      const authUser = await this.firebaseService.getAuth().getUser(decodedToken.uid);
      
      // Resolver rol: admin único por UID -> custom claims -> Firestore -> default
      const SINGLE_ADMIN_UID = process.env.ADMIN_UID || process.env.SINGLE_USER_UID;
      let role = undefined;

      // Prioridad 1: UID de admin único vía ENV
      if (SINGLE_ADMIN_UID && decodedToken.uid === SINGLE_ADMIN_UID) {
        role = ROLES.Admin;
      }

      // Prioridad 2: custom claims
      if (!role) {
        role = this.extractRoleFromClaims(decodedToken);
      }
      if (!role) {
        role = await this.getRoleFromFirestore(decodedToken.uid);
      }
      // Prioridad 4: por defecto User
      if (!role) role = ROLES.User;

      const user: FirebaseUser = {
        uid: decodedToken.uid,
        type: TokenType.FIREBASE,
        email: decodedToken.email,
        role,
        emailVerified: decodedToken.email_verified || false,
        displayName: decodedToken.name || authUser.displayName,
        metadata: {
          authTime: new Date(decodedToken.auth_time * 1000),
          issuedAt: new Date(decodedToken.iat * 1000),
          customClaims: authUser.customClaims || {},
          provider: decodedToken.firebase.sign_in_provider,
          picture: decodedToken.picture || authUser.photoURL,
          expiresAt: new Date(decodedToken.exp * 1000),
        },
      };

      this.loggerService.log(`Usuario Firebase autenticado: ${user.email}`, 'AuthService');
      return user;
    } catch (error) {
      this.loggerService.warn(`Token Firebase inválido: ${error.message}`, 'AuthService');
      throw new UnauthorizedException('Token Firebase inválido');
    }
  }

  /**
   * Validar API Key y retornar usuario API
   */
  async validateApiKey(apiKey: string): Promise<ApiKeyUser> {
    try {
      // TODO: Implementar validación de API keys desde base de datos
      // Por ahora, implementación básica de ejemplo
      
      if (!apiKey.startsWith('ak_')) {
        throw new UnauthorizedException('Formato de API key inválido');
      }

      // Simulación de validación - reemplazar con lógica real
      const mockApiKeyData = {
        keyId: 'mock_key_id',
        userId: 'api_user_123',
        name: 'API Key User',
        scopes: ['bots:read', 'chat:send', 'conversations:read'],
        rateLimits: {
          requestsPerHour: 1000,
          requestsPerMinute: 60,
        }
      };

      const user: ApiKeyUser = {
        uid: mockApiKeyData.userId,
        type: TokenType.API_KEY,
        role: ROLES.User, // API keys por defecto tienen rol de usuario
        keyId: mockApiKeyData.keyId,
        name: mockApiKeyData.name,
        apiScopes: mockApiKeyData.scopes,
        rateLimit: mockApiKeyData.rateLimits,
        metadata: {
          keyPrefix: apiKey.substring(0, 8),
          validatedAt: new Date(),
        },
      };

      this.loggerService.log(`API Key validada: ${user.keyId}`, 'AuthService');
      return user;
    } catch (error) {
      this.loggerService.warn(`API Key inválida: ${error.message}`, 'AuthService');
      throw new UnauthorizedException('API Key inválida');
    }
  }

  /**
   * Generar token de widget para un bot
   */
  async generateWidgetToken(
    botId: string,
    options: {
      sessionId?: string;
      scopes?: WidgetScope[];
      origin?: string;
      expiresIn?: string;
    } = {}
  ): Promise<string> {
    return await this.widgetTokenService.generateWidgetToken(botId, options);
  }

  /**
   * Detectar tipo de token por formato
   */
  private detectTokenType(token: string): TokenType {
    // API Keys empiezan con 'ak_'
    if (token.startsWith('ak_')) {
      return TokenType.API_KEY;
    }

    // Tokens JWT (Firebase y Widget) - verificar estructura
    if (token.includes('.')) {
      const decoded = this.widgetTokenService.decodeTokenUnsafe(token);
      if (decoded?.type === 'widget') {
        return TokenType.WIDGET;
      }
      // Asumir Firebase para otros JWTs
      return TokenType.FIREBASE;
    }

    // Por defecto, asumir Firebase
    return TokenType.FIREBASE;
  }

  /**
   * Verificar si un usuario tiene un rol específico
   */
  hasRole(user: User, requiredRole: AppRole): boolean {
    // Jerarquía de roles: admin > editor > user
    const roleHierarchy: Record<AppRole, number> = {
      [ROLES.Admin]: 3,
      [ROLES.Editor]: 2,
      [ROLES.User]: 1,
    };

    const userLevel = roleHierarchy[user.role] || 0;
    const requiredLevel = roleHierarchy[requiredRole] || 0;

    return userLevel >= requiredLevel;
  }

  /**
   * Verificar ownership de un recurso
   */
  async verifyOwnership(user: User, resourceType: string, resourceId: string): Promise<boolean> {
    // Para usuarios widget, solo pueden acceder al bot asociado
    if (user.type === TokenType.WIDGET) {
      const widgetUser = user as WidgetUser;
      if (resourceType === 'bot') {
        return widgetUser.botId === resourceId;
      }
      return false;
    }

    // Para usuarios Firebase/API, verificar ownership en base de datos
    if (resourceType === 'bot') {
      return await this.verifyBotOwnership(user.uid, resourceId);
    }
    
    if (resourceType === 'conversation') {
      return await this.verifyConversationOwnership(user.uid, resourceId);
    }

    // Por defecto, permitir acceso para recursos no especificados
    return true;
  }

  /**
   * Verificar ownership de un bot
   */
  private async verifyBotOwnership(userUid: string, botId: string): Promise<boolean> {
    try {
      const botDoc = await this.firebaseService.doc(`bots/${botId}`).get();
      if (!botDoc.exists) {
        return false;
      }
      
      const botData = botDoc.data();
      return botData?.userId === userUid;
    } catch (error) {
      this.loggerService.error('Error verificando ownership de bot', error.stack, 'AuthService');
      return false;
    }
  }

  /**
   * Verificar ownership de una conversación
   */
  private async verifyConversationOwnership(userUid: string, conversationId: string): Promise<boolean> {
    try {
      const conversationDoc = await this.firebaseService.doc(`conversations/${conversationId}`).get();
      if (!conversationDoc.exists) {
        return false;
      }
      
      const conversationData = conversationDoc.data();
      return conversationData?.userId === userUid;
    } catch (error) {
      this.loggerService.error('Error verificando ownership de conversación', error.stack, 'AuthService');
      return false;
    }
  }

  // === MÉTODOS LEGADOS MANTENIDOS PARA COMPATIBILIDAD ===

  /**
   * Verifica token y sincroniza usuario con Firestore (LEGACY)
   */
  async verifyAndSyncUser(idToken: string, displayName?: string) {
    const user = await this.validateFirebaseToken(idToken);
    
    // Sincronizar usuario en Firestore
    await this.syncUserToFirestore(user, displayName);

    return {
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || displayName || 'Usuario',
        lastLoginAt: new Date().toISOString(),
        roles: [user.role]
      },
      token: {
        uid: user.uid,
        email: user.email,
        name: user.displayName
      }
    };
  }

  /**
   * Login con Firebase ID Token (LEGACY)
   */
  async loginWithFirebaseToken(idToken: string, displayName?: string) {
    const user = await this.validateFirebaseToken(idToken);
    
    // Sincronizar usuario en Firestore
    const userData = await this.syncUserToFirestore(user, displayName);

    this.loggerService.log('User logged in with Firebase token', 'AuthService', {
      uid: user.uid,
      email: user.email,
      role: user.role,
    });

    return {
      user: userData,
      role: user.role,
      loginTime: new Date().toISOString(),
      tokenType: 'firebase',
    };
  }

  /**
   * Mapea custom claims de Firebase a roles de aplicación
   */
  private extractRoleFromClaims(claims: any): AppRole | undefined {
    // Verificar custom claims de Firebase
    const customClaims = claims.custom_claims || {};
    const roleFromClaims = customClaims.role || claims.role;
    
    if (roleFromClaims) {
      return this.normalizeRole(roleFromClaims);
    }

    // Verificar array de roles
    if (Array.isArray(customClaims.roles) && customClaims.roles.length > 0) {
      return this.normalizeRole(customClaims.roles[0]);
    }

    return undefined;
  }

  /**
   * Normaliza un valor de rol a los roles de aplicación
   */
  private normalizeRole(roleValue: any): AppRole | undefined {
    if (!roleValue) return undefined;

    // Si ya es un rol válido de la aplicación
    if (Object.values(ROLES).includes(roleValue)) {
      return roleValue as AppRole;
    }

    // Mapear strings comunes
    const normalized = String(roleValue).toLowerCase().trim();
    switch (normalized) {
      case 'admin':
      case 'administrator':
        return ROLES.Admin;
      case 'editor':
      case 'edit':
        return ROLES.Editor;
      case 'user':
      case 'usr':
      default:
        return ROLES.User;
    }
  }

  /**
   * Obtiene el rol del usuario desde Firestore
   */
  private async getRoleFromFirestore(uid: string): Promise<AppRole | undefined> {
    try {
      const userDoc = await this.firebaseService.doc(`users/${uid}`).get();
      
      if (userDoc.exists) {
        const userData = userDoc.data();
        return this.normalizeRole(userData?.role);
      }
    } catch (error) {
      this.loggerService.error('Failed to get role from Firestore', error.stack, 'AuthService', { uid });
    }
    
    return undefined;
  }

  /**
   * Sincroniza información del usuario en Firestore
   */
  private async syncUserToFirestore(user: FirebaseUser, displayName?: string) {
    const uid = user.uid;
    const userRef = this.firebaseService.doc(`users/${uid}`);
    
    try {
      // Verificar si el usuario ya existe
      const existingUser = await userRef.get();
      
      const userData = {
        uid,
        email: user.email || null,
        displayName: displayName || user.displayName || null,
        photoURL: user.metadata?.picture || null,
        emailVerified: user.emailVerified || false,
        role: user.role,
        lastLoginAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
      };

      if (existingUser.exists) {
        // Actualizar usuario existente (preservar createdAt)
        await userRef.update({
          ...userData,
          lastLoginAt: this.firebaseService.timestamp(),
        });
      } else {
        // Crear nuevo usuario
        await userRef.set({
          ...userData,
          createdAt: this.firebaseService.timestamp(),
        });
      }

      return userData;
    } catch (error) {
      this.loggerService.error('Failed to sync user to Firestore', error.stack, 'AuthService', { uid });
      throw error;
    }
  }
}