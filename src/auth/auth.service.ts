import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from '../firebase/firebase.service';
import { LoggerService } from '../core/utils/logger.service';
import { ROLES, Role as AppRole } from '../core/constants';
import * as crypto from 'crypto';

/**
 * Auth Service - Manejo de autenticación y autorización
 * 
 * Responsabilidades:
 * - Verificar Firebase ID Tokens
 * - Mapear custom claims a roles de aplicación
 * - Soportar API keys y tokens de widget para usuarios anónimos
 * - Sincronizar usuarios en Firestore
 * - Generar tokens firmados para widgets
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly firebaseService: FirebaseService,
    private readonly loggerService: LoggerService,
  ) {}

  /**
   * Verifica token y sincroniza usuario con Firestore
   */
  async verifyAndSyncUser(idToken: string, displayName?: string) {
    const decodedToken = await this.verifyFirebaseToken(idToken);
    
    // Sincronizar usuario en Firestore
    const userData = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      displayName: displayName || decodedToken.name || 'Usuario',
      lastLoginAt: new Date().toISOString(),
      roles: this.extractRoleFromClaims(decodedToken) ? [this.extractRoleFromClaims(decodedToken)] : [ROLES.User]
    };

    await this.firebaseService.getFirestore()
      .collection('users')
      .doc(decodedToken.uid)
      .set(userData, { merge: true });

    return {
      user: userData,
      token: decodedToken
    };
  }

  /**
   * Verifica un Firebase ID Token y retorna claims decodificados
   */
  async verifyFirebaseToken(idToken: string) {
    try {
      const decodedToken = await this.firebaseService.verifyIdToken(idToken);
      this.loggerService.log('Firebase token verified', 'Auth', { uid: decodedToken.uid });
      return decodedToken;
    } catch (error) {
      this.loggerService.error('Failed to verify Firebase token', error.stack, 'Auth');
      throw new UnauthorizedException('Invalid Firebase token');
    }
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
      this.loggerService.error('Failed to get role from Firestore', error.stack, 'Auth', { uid });
    }
    
    return undefined;
  }

  /**
   * Login con Firebase ID Token
   */
  async loginWithFirebaseToken(idToken: string, displayName?: string) {
    // Verificar y decodificar token
    const decodedToken = await this.verifyFirebaseToken(idToken);
    const uid = decodedToken.uid;

    // Resolver rol: custom claims -> Firestore -> default
    let role = this.extractRoleFromClaims(decodedToken);
    if (!role) {
      role = await this.getRoleFromFirestore(uid);
    }
    if (!role) {
      role = ROLES.User; // Rol por defecto
    }

    // Sincronizar usuario en Firestore
    const userData = await this.syncUserToFirestore(decodedToken, role, displayName);

    // Log del login
    this.loggerService.log('User logged in with Firebase token', 'Auth', {
      uid,
      email: userData.email,
      role,
    });

    return {
      user: userData,
      role,
      loginTime: new Date().toISOString(),
      tokenType: 'firebase',
    };
  }

  /**
   * Genera un token firmado para widgets (usuarios anónimos)
   */
  async generateWidgetToken(botId: string, sessionId?: string): Promise<string> {
    const payload = {
      type: 'widget',
      botId,
      sessionId: sessionId || crypto.randomUUID(),
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 horas
    };

    // En producción usar JWT con clave secreta
    const secret = this.configService.get('WIDGET_SECRET', 'default-secret');
    const token = Buffer.from(JSON.stringify(payload)).toString('base64');
    const signature = crypto.createHmac('sha256', secret).update(token).digest('hex');
    
    return `${token}.${signature}`;
  }

  /**
   * Verifica un token de widget
   */
  async verifyWidgetToken(token: string): Promise<any> {
    try {
      const [payload, signature] = token.split('.');
      const secret = this.configService.get('WIDGET_SECRET', 'default-secret');
      const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
      
      if (signature !== expectedSignature) {
        throw new UnauthorizedException('Invalid widget token signature');
      }

      const decoded = JSON.parse(Buffer.from(payload, 'base64').toString());
      
      if (decoded.exp < Math.floor(Date.now() / 1000)) {
        throw new UnauthorizedException('Widget token expired');
      }

      return decoded;
    } catch (error) {
      this.loggerService.error('Failed to verify widget token', error.stack, 'Auth');
      throw new UnauthorizedException('Invalid widget token');
    }
  }

  /**
   * Sincroniza información del usuario en Firestore
   */
  private async syncUserToFirestore(decodedToken: any, role: AppRole, displayName?: string) {
    const uid = decodedToken.uid;
    const userRef = this.firebaseService.doc(`users/${uid}`);
    
    try {
      // Obtener información adicional del usuario de Firebase Auth
      const authUser = await this.firebaseService.getAuth().getUser(uid);
      
      // Verificar si el usuario ya existe
      const existingUser = await userRef.get();
      
      const userData = {
        uid,
        email: authUser.email || null,
        displayName: displayName || authUser.displayName || null,
        photoURL: authUser.photoURL || null,
        emailVerified: authUser.emailVerified || false,
        role,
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
      this.loggerService.error('Failed to sync user to Firestore', error.stack, 'Auth', { uid });
      throw error;
    }
  }

  /**
   * Verifica si un usuario tiene un rol específico
   */
  hasRole(userRole: AppRole, requiredRole: AppRole): boolean {
    const roleHierarchy = {
      [ROLES.User]: 1,
      [ROLES.Editor]: 2,
      [ROLES.Admin]: 3,
    };

    return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
  }

  /**
   * Verifica ownership de un recurso
   */
  verifyOwnership(userUid: string, resourceUid: string): boolean {
    return userUid === resourceUid;
  }
}
