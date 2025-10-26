import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { User } from '../interfaces/auth.interface';

/**
 * Decorador para extraer información del usuario autenticado
 * 
 * El usuario es inyectado por el AuthGuard en req.user
 * 
 * @example
 * // Obtener usuario completo
 * @Get('profile')
 * getProfile(@GetUser() user: User) {
 *   return user;
 * }
 * 
 * // Obtener solo el UID
 * @Get('my-data')
 * getMyData(@GetUser('uid') uid: string) {
 *   return { userId: uid };
 * }
 * 
 * // Obtener tipo de usuario
 * @Get('user-type')
 * getUserType(@GetUser('type') userType: string) {
 *   return { type: userType };
 * }
 */
export const GetUser = createParamDecorator(
  (data: keyof User | undefined, ctx: ExecutionContext): User | any => {
    const request = ctx.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado en request. ¿Está aplicado el AuthGuard?');
    }

    // Si se especifica una propiedad, retornar solo esa propiedad
    if (data) {
      return user[data];
    }

    // Retornar usuario completo
    return user;
  },
);

/**
 * Alias moderno para GetUser. Extrae el usuario actual de la petición.
 * 
 * @example
 * @Get()
 * findAll(@CurrentUser() user: any) {
 *   return this.service.findAllByOwner(user.uid);
 * }
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Usuario no autenticado');
    }

    // Si se proporciona un dato específico, retornar solo esa propiedad
    if (data) {
      return user[data];
    }

    return user;
  },
);

/**
 * Decoradores de conveniencia para propiedades específicas
 */

/**
 * Obtener solo el UID del usuario
 */
export const GetUserId = () => GetUser('uid');

/**
 * Obtener solo el tipo de usuario
 */
export const GetUserType = () => GetUser('type');

/**
 * Obtener solo el rol del usuario
 */
export const GetUserRole = () => GetUser('role');

/**
 * Decorador UserId - Extrae específicamente el ID del usuario actual
 * Más robusto que GetUserId porque intenta encontrar el ID en diferentes campos
 * 
 * @example
 * @Get()
 * findAll(@UserId() userId: string) {
 *   return this.service.findAllByOwner(userId);
 * }
 */
export const UserId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Usuario no autenticado');
    }

    // Verificar si existe el ID de usuario en cualquiera de los campos posibles
    const userId = user.uid || user.user_id;
    
    if (!userId) {
      throw new UnauthorizedException('No se pudo obtener el ID de usuario');
    }

    return userId;
  },
);