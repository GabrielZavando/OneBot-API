/**
 * Ejemplo de aplicación de Auth Guards mejorados
 * 
 * Este archivo muestra cómo usar el nuevo sistema de autenticación
 * con diferentes tipos de usuarios y configuraciones granulares.
 */

import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiSecurity } from '@nestjs/swagger';
import { 
  Auth, 
  Authenticated, 
  AdminOnly, 
  OwnershipRequired, 
  RequireWidgetScopes,
  OwnerOrAdmin 
} from '../auth/decorators/auth.decorator';
import { WidgetScope } from '../auth/interfaces/auth.interface';
import { ROLES } from '../core/constants';
import { User } from '../auth/interfaces/auth.interface';
import { GetUser } from '../auth/decorators/user.decorator';

@Controller('bots')
@ApiTags('Bots')
@ApiSecurity('firebase-token')
@ApiSecurity('widget-token')
@ApiSecurity('api-key')
export class BotsControllerExample {

  /**
   * Endpoint público - Solo requiere autenticación básica
   * Soporta: Firebase, Widget, API Key
   */
  @Get()
  @Authenticated()
  @ApiOperation({ summary: 'Listar bots públicos' })
  async getPublicBots(@GetUser() user: User) {
    // Todos los usuarios autenticados pueden acceder
    return { 
      message: 'Lista de bots públicos',
      userType: user.type,
      userId: user.uid 
    };
  }

  /**
   * Solo administradores pueden crear bots
   */
  @Post()
  @AdminOnly()
  @ApiOperation({ summary: 'Crear nuevo bot (Admin only)' })
  async createBot(@Body() createBotDto: any, @GetUser() user: User) {
    return { 
      message: 'Bot creado por administrador',
      createdBy: user.uid 
    };
  }

  /**
   * Ownership requerido - Solo el dueño o admin puede ver el bot
   */
  @Get(':botId')
  @OwnerOrAdmin('bot', 'botId')
  @ApiOperation({ summary: 'Obtener bot específico' })
  async getBotById(@Param('botId') botId: string, @GetUser() user: User) {
    return { 
      message: `Bot ${botId} obtenido`,
      accessedBy: user.uid 
    };
  }

  /**
   * Widget con scopes específicos - Para chat embebido
   */
  @Post(':botId/chat')
  @RequireWidgetScopes([WidgetScope.CHAT_SEND, WidgetScope.CONVERSATION_CREATE])
  @ApiOperation({ summary: 'Enviar mensaje (Widget)' })
  async sendMessage(
    @Param('botId') botId: string,
    @Body() messageDto: any,
    @GetUser() user: User
  ) {
    return { 
      message: 'Mensaje enviado desde widget',
      botId,
      userType: user.type,
      sessionId: user.type === 'widget' ? (user as any).sessionId : null
    };
  }

  /**
   * Configuración avanzada - Múltiples condiciones
   */
  @Put(':botId/settings')
  @Auth({
    roles: [ROLES.Admin, ROLES.Editor],
    ownership: { resourceType: 'bot', paramName: 'botId' },
    custom: {
      checkRateLimit: true,
      checkOrigin: false
    }
  })
  @ApiOperation({ summary: 'Actualizar configuración del bot' })
  async updateBotSettings(
    @Param('botId') botId: string,
    @Body() settingsDto: any,
    @GetUser() user: User
  ) {
    return { 
      message: `Configuración del bot ${botId} actualizada`,
      updatedBy: user.uid,
      userRole: user.role 
    };
  }

  /**
   * Solo widgets de un bot específico
   */
  @Get(':botId/widget-info')
  @Auth({
    scopes: [WidgetScope.PROFILE_READ],
    ownership: { resourceType: 'bot', paramName: 'botId' },
    custom: {
      checkBotActive: true,
      checkOrigin: true
    }
  })
  @ApiOperation({ summary: 'Información para widget embebido' })
  async getWidgetInfo(@Param('botId') botId: string, @GetUser() user: User) {
    return { 
      botId,
      widgetConfig: {
        theme: 'default',
        features: ['chat', 'history']
      },
      sessionInfo: user.type === 'widget' ? {
        sessionId: (user as any).sessionId,
        scopes: (user as any).scopes
      } : null
    };
  }

  /**
   * Endpoint híbrido - Diferentes permisos según tipo de usuario
   */
  @Get(':botId/conversations')
  @Auth({
    roles: [ROLES.User], // Firebase users need User role minimum
    scopes: [WidgetScope.CHAT_HISTORY], // Widgets need history scope
    ownership: { resourceType: 'bot', paramName: 'botId' }
  })
  @ApiOperation({ summary: 'Obtener conversaciones del bot' })
  async getBotConversations(
    @Param('botId') botId: string,
    @Query('limit') limit: number = 10,
    @GetUser() user: User
  ) {
    // Diferentes comportamientos según tipo de usuario
    if (user.type === 'widget') {
      // Widgets solo ven conversaciones de su sesión
      return {
        conversations: [`Conversaciones de sesión ${(user as any).sessionId}`],
        type: 'widget-limited'
      };
    } else {
      // Firebase/API users ven todas las conversaciones
      return {
        conversations: [`Todas las conversaciones del bot ${botId}`],
        type: 'full-access',
        requestedBy: user.uid
      };
    }
  }

  /**
   * Solo administradores - Eliminar bot
   */
  @Delete(':botId')
  @AdminOnly()
  @ApiOperation({ summary: 'Eliminar bot (Admin only)' })
  async deleteBot(@Param('botId') botId: string, @GetUser() user: User) {
    return { 
      message: `Bot ${botId} eliminado`,
      deletedBy: user.uid 
    };
  }
}