import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { LoggerService } from '../../core/utils/logger.service';
import { AUTH_CONFIG_KEY } from '../../core/constants';
import { 
  User, 
  WidgetUser, 
  TokenType, 
  WidgetScope,
  AuthConfig 
} from '../interfaces/auth.interface';

// Importar el AuthService mejorado
import { AuthService as EnhancedAuthService } from '../auth-enhanced.service';

/**
 * Guard principal de autenticación - Maneja todos los tipos de token
 * 
 * Funcionalidades:
 * - Validación de tokens Firebase, Widget y API Key
 * - Verificación de roles y permisos
 * - Validación de ownership de recursos
 * - Soporte para scopes de widget
 * - Inyección del usuario en el request
 */
@Injectable()
export class EnhancedAuthGuard implements CanActivate {
  constructor(
    private readonly authService: EnhancedAuthService,
    private readonly reflector: Reflector,
    private readonly logger: LoggerService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    
    try {
      // 1. Extraer y validar token
      const token = this.extractToken(request);
      const user = await this.authService.validateToken(token);
      
      // 2. Inyectar usuario en request
      (request as any).user = user;
      
      // 3. Obtener configuración de autorización del endpoint
      const authConfig = this.reflector.get<AuthConfig>(
        AUTH_CONFIG_KEY,
        context.getHandler(),
      );
      
      // 4. Aplicar validaciones de autorización
      if (authConfig) {
        await this.authorize(user, authConfig, request);
      }

      this.logger.log(
        `Usuario autenticado: ${user.uid} (${user.type})`,
        'EnhancedAuthGuard',
        { 
          uid: user.uid, 
          type: user.type, 
          role: user.role,
          endpoint: `${request.method} ${request.path}`
        }
      );

      return true;
    } catch (error) {
      this.logger.warn(
        `Acceso denegado: ${error.message}`,
        'EnhancedAuthGuard',
        { 
          path: request.path,
          method: request.method,
          userAgent: request.get('User-Agent'),
        }
      );
      throw error;
    }
  }

  /**
   * Extraer token del request (Header Authorization o Query)
   */
  private extractToken(request: Request): string {
    // 1. Bearer token en Authorization header
    const authHeader = request.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // 2. API Key en Authorization header
    if (authHeader?.startsWith('ApiKey ')) {
      return authHeader.substring(7);
    }

    // 3. Token en query parameter (para widgets)
    const queryToken = request.query.token as string;
    if (queryToken) {
      return queryToken;
    }

    // 4. API Key en header personalizado
    const apiKey = request.headers['x-api-key'] as string;
    if (apiKey) {
      return apiKey;
    }

    throw new UnauthorizedException('Token de autorización requerido');
  }

  /**
   * Aplicar validaciones de autorización según configuración
   */
  private async authorize(
    user: User, 
    config: AuthConfig, 
    request: Request
  ): Promise<void> {
    // Fast-path: admin único por UID
    const SINGLE_ADMIN_UID = process.env.ADMIN_UID || process.env.SINGLE_USER_UID;
    if (SINGLE_ADMIN_UID && user.uid === SINGLE_ADMIN_UID) {
      // Usuario admin global: omitir roles, scopes y ownership
      return;
    }
    // 1. Verificar roles requeridos
    if (config.roles && config.roles.length > 0) {
      const hasRole = config.roles.some(role => 
        this.authService.hasRole(user, role)
      );
      
      if (!hasRole) {
        throw new ForbiddenException(
          `Rol requerido: ${config.roles.join(' o ')}`
        );
      }
    }

    // 2. Verificar scopes para widgets
    if (user.type === TokenType.WIDGET && config.scopes) {
      const widgetUser = user as WidgetUser;
      const hasScope = config.scopes.some(scope => 
        widgetUser.scopes.includes(scope)
      );
      
      if (!hasScope) {
        throw new ForbiddenException(
          `Scope requerido: ${config.scopes.join(' o ')}`
        );
      }
    }

    // 3. Verificar ownership si está configurado
    if (config.ownership && config.ownership.resourceType) {
      const resourceId = this.extractResourceId(
        request, 
        config.ownership.paramName || 'id'
      );
      
      if (!resourceId) {
        throw new ForbiddenException('ID de recurso requerido');
      }

      const hasOwnership = await this.authService.verifyOwnership(
        user,
        config.ownership.resourceType,
        resourceId
      );
      
      if (!hasOwnership) {
        throw new ForbiddenException('No tienes acceso a este recurso');
      }
    }

    // 4. Validaciones personalizadas adicionales
    if (config.custom) {
      await this.applyCustomValidations(user, config.custom, request);
    }
  }

  /**
   * Extraer ID de recurso del request
   */
  private extractResourceId(request: Request, paramName: string): string | null {
    // 1. Parámetros de ruta
    if (request.params[paramName]) {
      return request.params[paramName];
    }

    // 2. Query parameters
    if (request.query[paramName]) {
      return request.query[paramName] as string;
    }

    // 3. Body (para POST/PUT)
    if (request.body && request.body[paramName]) {
      return request.body[paramName];
    }

    return null;
  }

  /**
   * Aplicar validaciones personalizadas
   */
  private async applyCustomValidations(
    user: User,
    customConfig: AuthConfig['custom'],
    request: Request
  ): Promise<void> {
    // Validación de límites de rate para API keys
    if (customConfig?.checkRateLimit && user.type === TokenType.API_KEY) {
      // TODO: Implementar verificación de rate limiting
      this.logger.log('Rate limit check (not implemented)', 'EnhancedAuthGuard');
    }

    // Validación de origen para widgets
    if (customConfig?.checkOrigin && user.type === TokenType.WIDGET) {
      const widgetUser = user as WidgetUser;
      const requestOrigin = request.get('Origin') || request.get('Referer');
      
      if (widgetUser.origin && requestOrigin && !requestOrigin.includes(widgetUser.origin)) {
        throw new ForbiddenException('Origen no autorizado');
      }
    }

    // Validación de bot activo para widgets
    if (customConfig?.checkBotActive && user.type === TokenType.WIDGET) {
      const widgetUser = user as WidgetUser;
      // TODO: Verificar que el bot esté activo
      this.logger.log(`Bot active check for ${widgetUser.botId}`, 'EnhancedAuthGuard');
    }
  }
}