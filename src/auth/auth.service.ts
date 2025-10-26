import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from '../firebase/firebase.service';
import { LoggerService } from '../core/utils/logger.service';
import { ROLES, Role as AppRole } from '../core/constants';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { getProfileImageUrl } from './interfaces/auth.interface';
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

    // Generar refresh token
    const refreshToken = await this.generateRefreshToken(uid);

    // Log del login
    this.loggerService.log('User logged in with Firebase token', 'Auth', {
      uid,
      email: userData.email,
      role,
    });

    return {
      user: userData,
      role,
      token: idToken,
      expiresAt: new Date(decodedToken.exp * 1000),
      refreshToken,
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

  /**
   * Genera un refresh token seguro para un usuario
   */
  async generateRefreshToken(uid: string): Promise<string> {
    const payload = {
      uid,
      type: 'refresh',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60), // 30 días
    };

    const secret = this.configService.get('JWT_REFRESH_SECRET', 'default-refresh-secret');
    const token = Buffer.from(JSON.stringify(payload)).toString('base64');
    const signature = crypto.createHmac('sha256', secret).update(token).digest('hex');
    
    const refreshToken = `${token}.${signature}`;

    // Almacenar refresh token en Firestore
    await this.storeRefreshToken(uid, refreshToken, new Date(payload.exp * 1000));

    return refreshToken;
  }

  /**
   * Almacena el refresh token en Firestore
   */
  private async storeRefreshToken(uid: string, refreshToken: string, expiresAt: Date): Promise<void> {
    try {
      const userRef = this.firebaseService.doc(`users/${uid}`);
      await userRef.update({
        refreshToken,
        refreshTokenExpiresAt: expiresAt.toISOString(),
        updatedAt: this.firebaseService.timestamp(),
      });

      this.loggerService.log('Refresh token stored', 'Auth', { uid });
    } catch (error) {
      this.loggerService.error('Failed to store refresh token', error.stack, 'Auth', { uid });
      throw error;
    }
  }

  /**
   * Verifica y procesa un refresh token
   */
  async refreshUserToken(refreshToken: string): Promise<{ user: any; newToken: string; expiresAt: Date }> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token requerido');
    }

    try {
      // Verificar formato del refresh token
      const [payload, signature] = refreshToken.split('.');
      if (!payload || !signature) {
        throw new UnauthorizedException('Formato de refresh token inválido');
      }

      // Verificar firma
      const secret = this.configService.get('JWT_REFRESH_SECRET', 'default-refresh-secret');
      const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
      
      if (signature !== expectedSignature) {
        throw new UnauthorizedException('Refresh token inválido');
      }

      // Decodificar payload
      const decoded = JSON.parse(Buffer.from(payload, 'base64').toString());
      
      // Verificar expiración
      if (decoded.exp < Math.floor(Date.now() / 1000)) {
        throw new UnauthorizedException('Refresh token expirado');
      }

      // Verificar que el refresh token coincida con el almacenado
      const userDoc = await this.firebaseService.doc(`users/${decoded.uid}`).get();
      if (!userDoc.exists) {
        throw new UnauthorizedException('Usuario no encontrado');
      }

      const userData = userDoc.data();
      if (!userData) {
        throw new UnauthorizedException('Datos de usuario no encontrados');
      }

      if (userData.refreshToken !== refreshToken) {
        throw new UnauthorizedException('Refresh token inválido o revocado');
      }

      // Generar nuevo Firebase custom token
      const newFirebaseToken = await this.firebaseService.getAuth().createCustomToken(decoded.uid, {
        role: userData.role
      });

      // El custom token de Firebase tiene expiración de 1 hora por defecto
      const expiresAt = new Date(Date.now() + (60 * 60 * 1000)); // 1 hora

      this.loggerService.log('Token refreshed successfully', 'Auth', { 
        uid: decoded.uid,
        email: userData.email 
      });

      return {
        user: userData,
        newToken: newFirebaseToken,
        expiresAt,
      };
    } catch (error) {
      this.loggerService.error('Failed to refresh token', error.stack, 'Auth');
      
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      
      throw new UnauthorizedException('Error al procesar refresh token');
    }
  }

  /**
   * Revoca un refresh token específico
   */
  async revokeRefreshToken(uid: string): Promise<void> {
    try {
      const userRef = this.firebaseService.doc(`users/${uid}`);
      await userRef.update({
        refreshToken: null,
        refreshTokenExpiresAt: null,
        updatedAt: this.firebaseService.timestamp(),
      });

      this.loggerService.log('Refresh token revoked', 'Auth', { uid });
    } catch (error) {
      this.loggerService.error('Failed to revoke refresh token', error.stack, 'Auth', { uid });
      throw error;
    }
  }

  /**
   * Valida si un token necesita ser renovado
   */
  needsRefresh(expiresAt: Date): boolean {
    const now = new Date();
    const timeUntilExpiry = expiresAt.getTime() - now.getTime();
    const fiveMinutes = 5 * 60 * 1000; // 5 minutos en milliseconds
    
    return timeUntilExpiry <= fiveMinutes;
  }

  /**
   * Actualiza el perfil del usuario
   */
  async updateUserProfile(uid: string, updateProfileDto: UpdateProfileDto, photo?: Express.Multer.File): Promise<any> {
    try {
      const userRef = this.firebaseService.doc(`users/${uid}`);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        throw new UnauthorizedException('Usuario no encontrado');
      }

      const userData = userDoc.data();
      if (!userData) {
        throw new UnauthorizedException('Datos de usuario no encontrados');
      }
      let photoURL = userData.photoURL;

      // Subir imagen si se proporciona
      if (photo) {
        photoURL = await this.uploadProfileImage(uid, photo);
      }

      // Preparar datos de actualización
      const updateData: any = {
        updatedAt: this.firebaseService.timestamp(),
        updatedBy: uid, // El usuario se actualiza a sí mismo
      };

      if (updateProfileDto.displayName !== undefined) {
        updateData.displayName = updateProfileDto.displayName;
      }

      if (updateProfileDto.email !== undefined) {
        updateData.email = updateProfileDto.email;
      }

      if (photoURL !== undefined) {
        updateData.photoURL = photoURL;
      }

      // Actualizar en Firestore
      await userRef.update(updateData);

      // Obtener datos actualizados
      const updatedUserDoc = await userRef.get();
      const updatedUserData = updatedUserDoc.data();
      if (!updatedUserData) {
        throw new Error('Error al obtener datos actualizados del usuario');
      }

      this.loggerService.log('User profile updated', 'Auth', { uid });

      return {
        uid: updatedUserData.uid,
        email: updatedUserData.email,
        displayName: updatedUserData.displayName,
        photoURL: getProfileImageUrl(updatedUserData.photoURL),
        emailVerified: updatedUserData.emailVerified,
        role: updatedUserData.role,
        createdAt: updatedUserData.createdAt,
        updatedAt: updatedUserData.updatedAt,
        createdBy: updatedUserData.createdBy,
        updatedBy: updatedUserData.updatedBy,
        lastLoginAt: updatedUserData.lastLoginAt,
        loginCount: updatedUserData.loginCount,
      };
    } catch (error) {
      this.loggerService.error('Failed to update user profile', error.stack, 'Auth', { uid });
      throw error;
    }
  }

  /**
   * Sube una imagen de perfil a Firebase Storage
   */
  private async uploadProfileImage(uid: string, file: Express.Multer.File): Promise<string> {
    try {
      const bucket = this.firebaseService.getStorage().bucket();
      const fileName = `profiles/${uid}/profile-${Date.now()}.${file.mimetype.split('/')[1]}`;
      const fileUpload = bucket.file(fileName);

      await fileUpload.save(file.buffer, {
        metadata: {
          contentType: file.mimetype,
        },
        public: true,
      });

      const [url] = await fileUpload.getSignedUrl({
        action: 'read',
        expires: '03-09-2491', // Fecha lejana para URL permanente
      });

      return url;
    } catch (error) {
      this.loggerService.error('Failed to upload profile image', error.stack, 'Auth', { uid });
      throw new Error('Error al subir la imagen de perfil');
    }
  }
}
