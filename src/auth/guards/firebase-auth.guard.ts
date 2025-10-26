import { 
  CanActivate, 
  ExecutionContext, 
  Injectable, 
  Logger,
  UnauthorizedException 
} from '@nestjs/common';
import { FirebaseService } from '../../firebase/firebase.service';
import { LoggerService } from '../../core/utils/logger.service';
import * as admin from 'firebase-admin';

/**
 * FirebaseAuthGuard - Guard específico para autenticación con Firebase
 * 
 * Responsabilidades:
 * - Verificar tokens de Firebase
 * - Normalizar campos del usuario (uid, user_id, etc.)
 * - Manejar errores de autenticación específicos de Firebase
 */
@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  private readonly logger = new Logger(FirebaseAuthGuard.name);

  constructor(
    private readonly firebaseService: FirebaseService,
    private readonly loggerService: LoggerService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    this.logger.log('FirebaseAuthGuard executed');
    const request = context.switchToHttp().getRequest();
    
    // Extraer token del header
    const authHeader = request.headers?.authorization || '';
    const [scheme, token] = authHeader.split(' ');
    
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing or invalid Bearer token');
    }

    try {
      // Verificar token de Firebase
      const decoded = await this.firebaseService.getAuth().verifyIdToken(token);
      
      // Normalizar campos del usuario
      request.user = {
        uid: decoded.user_id || decoded.uid,        // alias estándar interno
        user_id: decoded.user_id || decoded.uid,     // campo original
        email: decoded.email || null,
        name: decoded.name || null,
        picture: decoded.picture || null,
        emailVerified: decoded.email_verified || false,
      };
      
      this.loggerService.log('Firebase auth successful', 'FirebaseAuthGuard', {
        uid: request.user.uid,
        email: request.user.email,
      });
      
      return true;
    } catch (error) {
      // Manejar errores específicos de Firebase
      this.handleFirebaseAuthError(error);
      
      // Si llegamos aquí, hay un error no manejado
      this.loggerService.error('Authentication failed', error.stack, 'FirebaseAuthGuard');
      throw new UnauthorizedException('Authentication failed');
    }
  }

  /**
   * Maneja errores específicos de Firebase Auth y lanza excepciones apropiadas
   */
  private handleFirebaseAuthError(error: any): never {
    // Verificar si es un error de Firebase Auth por el código de error
    if (error.code?.startsWith('auth/')) {
      
      // Mapear códigos de error comunes a mensajes más amigables
      switch (error.code) {
        case 'auth/id-token-expired':
          throw new UnauthorizedException('Token expired, please login again');
        case 'auth/id-token-revoked':
          throw new UnauthorizedException('Token has been revoked, please login again');
        case 'auth/invalid-id-token':
          throw new UnauthorizedException('Invalid token format');
        case 'auth/user-disabled':
          throw new UnauthorizedException('User account has been disabled');
        default:
          throw new UnauthorizedException('Authentication failed: ' + error.message);
      }
    }
    
    // Relanzar el error original si no es específico de Firebase Auth
    throw error;
  }
}