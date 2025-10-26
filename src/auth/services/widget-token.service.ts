import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '../../core/utils/logger.service';
import { ROLES } from '../../core/constants';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { 
  WidgetTokenPayload, 
  WidgetUser, 
  WidgetScope, 
  TokenType 
} from '../interfaces/auth.interface';

/**
 * Widget Token Service - Manejo de tokens para widgets embebidos
 * 
 * Responsabilidades:
 * - Generar tokens JWT firmados para widgets
 * - Verificar y validar tokens de widget
 * - Gestionar alcances y permisos limitados
 * - Trackear sesiones de widget
 */
@Injectable()
export class WidgetTokenService {
  private readonly secret: string;
  private readonly algorithm = 'HS256';
  private readonly defaultExpiration = '24h';

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    // Usar una clave secreta específica para widgets o generar una
    this.secret = this.configService.get<string>('WIDGET_JWT_SECRET') || 
                  this.generateDefaultSecret();
  }

  /**
   * Generar token de widget para un bot específico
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
    const sessionId = options.sessionId || this.generateSessionId();
    const scopes = options.scopes || [
      WidgetScope.CHAT_SEND,
      WidgetScope.CHAT_HISTORY,
      WidgetScope.CONVERSATION_CREATE,
    ];

    const payload: WidgetTokenPayload = {
      type: 'widget',
      botId,
      sessionId,
      scopes,
      origin: options.origin,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + this.parseExpiration(options.expiresIn || this.defaultExpiration),
    };

    try {
      const token = jwt.sign(payload, this.secret, { 
        algorithm: this.algorithm,
        issuer: 'onebot-api',
        subject: `widget:${botId}`,
      });

      this.logger.log(`Widget token generado para bot ${botId}`, 'WidgetTokenService', {
        sessionId,
        scopes,
        origin: options.origin,
      });

      return token;
    } catch (error) {
      this.logger.error('Error generando token de widget', error.stack, 'WidgetTokenService');
      throw new BadRequestException('Error generando token de widget');
    }
  }

  /**
   * Verificar y decodificar token de widget
   */
  async verifyWidgetToken(token: string): Promise<WidgetUser> {
    try {
      const decoded = jwt.verify(token, this.secret, {
        algorithms: [this.algorithm],
        issuer: 'onebot-api',
      }) as WidgetTokenPayload;

      // Verificar que es un token de widget
      if (decoded.type !== 'widget') {
        throw new UnauthorizedException('Token no es de tipo widget');
      }

      // Verificar expiración
      const now = Math.floor(Date.now() / 1000);
      if (decoded.exp && decoded.exp < now) {
        throw new UnauthorizedException('Token de widget expirado');
      }

      // Construir usuario de widget
      const user: WidgetUser = {
        uid: `widget_${decoded.sessionId}`,
        type: TokenType.WIDGET,
        role: ROLES.User, // Los widgets siempre tienen rol de usuario
        botId: decoded.botId,
        sessionId: decoded.sessionId,
        scopes: decoded.scopes || [],
        expiresAt: new Date(decoded.exp * 1000),
        origin: decoded.origin,
        metadata: {
          iat: decoded.iat,
          tokenType: 'widget',
        },
      };

      this.logger.log(`Token de widget verificado`, 'WidgetTokenService', {
        sessionId: decoded.sessionId,
        botId: decoded.botId,
        scopes: decoded.scopes,
      });

      return user;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        this.logger.warn(`Token de widget inválido: ${error.message}`, 'WidgetTokenService');
        throw new UnauthorizedException('Token de widget inválido');
      }
      
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      this.logger.error('Error verificando token de widget', error.stack, 'WidgetTokenService');
      throw new UnauthorizedException('Error verificando token de widget');
    }
  }

  /**
   * Verificar si un usuario de widget tiene un scope específico
   */
  hasScope(user: WidgetUser, requiredScope: WidgetScope): boolean {
    return user.scopes.includes(requiredScope);
  }

  /**
   * Verificar si un usuario de widget tiene todos los scopes requeridos
   */
  hasAllScopes(user: WidgetUser, requiredScopes: WidgetScope[]): boolean {
    return requiredScopes.every(scope => this.hasScope(user, scope));
  }

  /**
   * Verificar si un usuario de widget tiene al menos uno de los scopes
   */
  hasAnyScope(user: WidgetUser, requiredScopes: WidgetScope[]): boolean {
    return requiredScopes.some(scope => this.hasScope(user, scope));
  }

  /**
   * Generar un ID de sesión único
   */
  private generateSessionId(): string {
    return `ws_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  /**
   * Generar secreto por defecto si no está configurado
   */
  private generateDefaultSecret(): string {
    this.logger.warn(
      'WIDGET_JWT_SECRET no configurado, usando secreto generado. ' +
      'Configure WIDGET_JWT_SECRET en producción.',
      'WidgetTokenService'
    );
    return crypto.randomBytes(64).toString('hex');
  }

  /**
   * Parsear string de expiración a segundos
   */
  private parseExpiration(expiresIn: string): number {
    const units: Record<string, number> = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
    };

    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new BadRequestException(`Formato de expiración inválido: ${expiresIn}`);
    }

    const [, value, unit] = match;
    return parseInt(value) * units[unit];
  }

  /**
   * Invalidar token (para implementación futura con blacklist)
   */
  async invalidateToken(token: string): Promise<void> {
    // TODO: Implementar blacklist de tokens
    this.logger.log('Token invalidado (blacklist no implementada)', 'WidgetTokenService');
  }

  /**
   * Obtener información de un token sin verificar completamente (para debugging)
   */
  decodeTokenUnsafe(token: string): WidgetTokenPayload | null {
    try {
      return jwt.decode(token) as WidgetTokenPayload;
    } catch {
      return null;
    }
  }
}