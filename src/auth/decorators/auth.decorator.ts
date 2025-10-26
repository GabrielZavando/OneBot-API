import { SetMetadata, applyDecorators, UseGuards } from '@nestjs/common';
import { EnhancedAuthGuard } from '../guards/enhanced-auth.guard';
import { AuthConfig, WidgetScope as WidgetScopeEnum } from '../interfaces/auth.interface';
import { Role, AUTH_CONFIG_KEY } from '../../core/constants';

/**
 * Decorador principal de autenticación con configuración avanzada
 * 
 * @param config Configuración de autenticación y autorización
 * 
 * @example
 * // Solo autenticación básica
 * @Auth()
 * 
 * // Requiere rol específico
 * @Auth({ roles: [ROLES.Admin] })
 * 
 * // Verificar ownership
 * @Auth({ ownership: { resourceType: 'bot', paramName: 'botId' } })
 * 
 * // Para widgets con scopes específicos
 * @Auth({ scopes: [WidgetScopeEnum.CHAT_SEND] })
 */
export function Auth(config: AuthConfig = {}) {
  return applyDecorators(
    SetMetadata(AUTH_CONFIG_KEY, config),
    UseGuards(EnhancedAuthGuard),
  );
}

/**
 * Decoradores de conveniencia para casos comunes
 */

/**
 * Requiere autenticación básica (cualquier usuario válido)
 */
export const Authenticated = () => Auth();

/**
 * Requiere rol de administrador
 */
export const AdminOnly = () => Auth({ roles: ['admin_rol'] as Role[] });

/**
 * Requiere rol de editor o superior
 */
export const EditorOrAdmin = () => Auth({ roles: ['edit_rol', 'admin_rol'] as Role[] });

/**
 * Verificar ownership del recurso especificado
 */
export const OwnershipRequired = (resourceType: string, paramName: string = 'id') =>
  Auth({ ownership: { resourceType, paramName } });

/**
 * Para endpoints de widget con scopes específicos
 */
export const RequireWidgetScopes = (scopes: WidgetScopeEnum[]) => Auth({ scopes });

/**
 * Combinación de rol y ownership
 */
export const OwnerOrAdmin = (resourceType: string, paramName: string = 'id') =>
  Auth({ 
    roles: ['admin_rol'] as Role[], 
    ownership: { resourceType, paramName } 
  });
