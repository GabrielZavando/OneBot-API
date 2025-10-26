import { 
  CanActivate, 
  ExecutionContext, 
  ForbiddenException, 
  Injectable, 
  UnauthorizedException 
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_CONFIG_KEY, AuthConfig, ROLES, Role } from '../../core/constants';
import { AuthService } from '../auth.service';
import { LoggerService } from '../../core/utils/logger.service';

/**
 * Auth Guard - Manejo de autenticación y autorización
 * 
 * Responsabilidades:
 * - Verificar tokens Firebase e tokens de widget
 * - Verificar roles y ownership
 * - Construir req.user con información del usuario
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
    private readonly loggerService: LoggerService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Leer metadata del handler o clase
    const authConfig = this.reflector.getAllAndOverride<AuthConfig>(AUTH_CONFIG_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();

    // Si no hay configuración de Auth, el endpoint es público
    if (!authConfig) {
      return true;
    }

    // Si hay configuración de @Auth(), SIEMPRE autenticar
    // Extraer token del header
    const authHeader = request.headers?.authorization || '';
    const [scheme, token] = authHeader.split(' ');
    
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }

    try {
      // Verificar tipo de token y autenticar
      const user = await this.authenticateToken(token, request);
      request.user = user;

      // Verificar autorización (roles/ownership) solo si están configurados
      if (authConfig.roles?.length || authConfig.ownership) {
        return this.authorize(user, authConfig, request);
      }

      // Si solo se requiere autenticación básica (sin roles ni ownership)
      return true;
    } catch (error) {
      this.loggerService.error('Authentication failed', error.stack, 'AuthGuard');
      
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }
      
      throw new UnauthorizedException('Authentication failed');
    }
  }

  /**
   * Autentica el token y retorna información del usuario
   */
  private async authenticateToken(token: string, request: any) {
    // Determinar tipo de token
    const parts = token.split('.');
    
    // Firebase JWT tiene 3 partes: header.payload.signature
    // Widget token tiene 2 partes (custom format)
    if (parts.length === 3) {
      // Token de Firebase (JWT estándar)
      const decodedToken = await this.authService.verifyFirebaseToken(token);
      
      // Obtener rol del usuario
      const userRole = await this.getUserRole(decodedToken);
      
      return {
        uid: decodedToken.uid,
        email: decodedToken.email || null,
        type: 'firebase',
        role: userRole,
        emailVerified: decodedToken.email_verified || false,
      };
    } else if (parts.length === 2) {
      // Token de widget (custom)
      const widgetPayload = await this.authService.verifyWidgetToken(token);
      return {
        uid: `widget_${widgetPayload.sessionId}`,
        type: 'widget',
        botId: widgetPayload.botId,
        sessionId: widgetPayload.sessionId,
        role: ROLES.User, // Los widgets siempre tienen rol de usuario
      };
    } else {
      throw new UnauthorizedException('Invalid token format');
    }
  }

  /**
   * Obtiene el rol del usuario desde custom claims o Firestore
   */
  private async getUserRole(decodedToken: any): Promise<Role> {
    // Intentar obtener rol desde custom claims
    const claimsRole = decodedToken.custom_claims?.role || decodedToken.role;
    if (claimsRole && Object.values(ROLES).includes(claimsRole)) {
      return claimsRole as Role;
    }

    // Fallback: obtener desde Firestore (esto podría optimizarse con cache)
    try {
      // En un guard, es mejor mantener esto simple y usar el AuthService
      // El AuthService ya tiene la lógica para obtener roles
      return ROLES.User; // Por ahora, rol por defecto
    } catch (error) {
      this.loggerService.warn('Failed to get user role, using default', 'AuthGuard', { 
        uid: decodedToken.uid 
      });
      return ROLES.User;
    }
  }

  /**
   * Verifica autorización basada en roles y ownership
   */
  private authorize(user: any, config: AuthConfig, request: any): boolean {
    const checks: boolean[] = [];

    // Verificar roles requeridos
    if (config.roles?.length) {
      const hasRequiredRole = config.roles.some(requiredRole => 
        this.authService.hasRole(user.role, requiredRole)
      );
      checks.push(hasRequiredRole);
      
      if (!hasRequiredRole) {
        this.loggerService.warn('User lacks required role', 'AuthGuard', {
          userRole: user.role,
          requiredRoles: config.roles,
          uid: user.uid,
        });
      }
    }

    // Verificar ownership
    if (config.ownership) {
      const paramName = config.ownership.paramName || 'id';
      const paramValue = request.params?.[paramName];
      const ownsResource = this.authService.verifyOwnership(user.uid, paramValue);
      checks.push(ownsResource);
      
      if (!ownsResource) {
        this.loggerService.warn('User does not own resource', 'AuthGuard', {
          uid: user.uid,
          resourceType: config.ownership.resourceType,
          paramName,
          resourceValue: paramValue,
        });
      }
    }

    // Al menos una verificación debe pasar
    const authorized = checks.length === 0 || checks.some(Boolean);
    
    if (!authorized) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return authorized;
  }
}
