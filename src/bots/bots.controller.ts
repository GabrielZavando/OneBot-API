import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Logger,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BotsService } from './bots.service';
import { CreateBotDto } from './dto/create-bot.dto';
import { UpdateBotDto } from './dto/update-bot.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { UserId, CurrentUser } from '../auth/decorators/user.decorator';
import { ROLES } from '../core/constants';

/**
 * Bots Controller - Gestión de bots
 */
@ApiTags('bots')
@ApiBearerAuth()
@Controller('bots')
export class BotsController {
  private readonly logger = new Logger(BotsController.name);
  
  constructor(private readonly botsService: BotsService) {}

  /**
   * Crear un nuevo bot.
   * Solo requiere el nombre, el resto de la configuración se completa mediante PATCH.
   * 
   * @param createBotDto - Solo contiene el nombre del bot
   * @param userId - UID del usuario autenticado (extraído del token)
   * @returns Bot creado con valores por defecto
   */
  @Post()
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ 
    summary: 'Crear un nuevo bot (solo nombre)', 
    description: `Crea un bot básico con solo el nombre. 
    
    Valores por defecto asignados:
    - description: "" (vacío)
    - systemPrompt: null (sin configurar)
    - llmProfileId: null (sin proveedor LLM)
    - vectorstoreProfileId: null (sin RAG)
    - uiProfileId: null (sin widget)
    - useVectorstore: false
    - isActive: true
    - settings: {}
    
    Siguiente paso: Usar PATCH /bots/:id para completar la configuración.` 
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Bot creado exitosamente',
    schema: {
      example: {
        id: 'bot_abc123xyz',
        name: 'Mi Asistente',
        description: '',
        ownerId: 'user_xyz789',
        isActive: true,
        useVectorstore: false,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos (nombre faltante o inválido)' })
  @ApiResponse({ status: 401, description: 'No autorizado - Token inválido o expirado' })
  create(@Body() createBotDto: CreateBotDto, @UserId() userId: string) {
    this.logger.log(`Creando bot para usuario: ${userId}`);
    return this.botsService.create(createBotDto, userId);
  }

  /**
   * Obtener todos los bots del usuario con paginación.
   * Retorna solo los bots que pertenecen al usuario autenticado.
   * 
   * @param userId - UID del usuario autenticado
   * @param limit - Número máximo de bots a retornar (por defecto 10)
   * @param offset - Número de bots a saltar (por defecto 0)
   * @returns Array de bots con información de paginación
   */
  @Get()
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ 
    summary: 'Listar bots del usuario autenticado',
    description: 'Retorna todos los bots del usuario con soporte para paginación.' 
  })
  @ApiQuery({ 
    name: 'limit', 
    required: false, 
    type: Number, 
    description: 'Número máximo de bots a retornar',
    example: 10 
  })
  @ApiQuery({ 
    name: 'offset', 
    required: false, 
    type: Number, 
    description: 'Número de bots a saltar (para paginación)',
    example: 0 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Listado de bots con paginación',
    schema: {
      example: {
        bots: [
          {
            id: 'bot_123',
            name: 'Asistente Ventas',
            description: 'Bot para ventas',
            isActive: true,
            createdAt: '2024-01-01T00:00:00Z'
          }
        ],
        pagination: {
          total: 25,
          limit: 10,
          offset: 0,
          hasMore: true
        }
      }
    }
  })
  findAll(
    @UserId() userId: string,
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ) {
    this.logger.log(`Buscando bots para usuario: ${userId} (limit: ${limit}, offset: ${offset})`);
    return this.botsService.findByOwner(userId, limit, offset);
  }

  /**
   * Obtener un bot específico
   */
    @Get(':id')
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ summary: 'Obtener un bot por ID' })
  @ApiResponse({ status: 200, description: 'Bot encontrado' })
  findOne(@Param('id') id: string, @UserId() userId: string) {
    this.logger.log(`Obteniendo bot ${id} para usuario: ${userId}`);
    return this.botsService.findOne(id, userId);
  }

  /**
   * Obtener configuración de orquestación de un bot
   */
  @Get(':id/orchestration')
  @Auth({ ownership: { resourceType: 'bot', paramName: 'id' } })
  @ApiOperation({ summary: 'Obtener configuración de orquestación del bot' })
  getOrchestration(@Param('id') id: string, @UserId() userId: string) {
    this.logger.log(`Obteniendo configuración de orquestación para bot ${id}, usuario: ${userId}`);
    return this.botsService.getOrchestrationConfig(id, userId);
  }

  /**
   * Actualizar un bot existente.
   * Todos los campos son opcionales - solo se actualizan los campos enviados.
   * 
   * Casos de uso comunes:
   * 1. Configuración inicial: Agregar description, systemPrompt, profiles
   * 2. Actualizar comportamiento: Modificar systemPrompt, settings
   * 3. Cambiar proveedores: Actualizar llmProfileId, vectorstoreProfileId
   * 4. Activar/desactivar: Cambiar isActive
   * 
   * @param id - ID del bot a actualizar
   * @param updateBotDto - Campos a actualizar (todos opcionales)
   * @param userId - UID del usuario autenticado
   * @returns Bot actualizado con todos sus campos
   */
  @Patch(':id')
  @Auth({ ownership: { resourceType: 'bot', paramName: 'id' } })
  @ApiOperation({ 
    summary: 'Actualizar un bot por ID',
    description: `Actualiza un bot existente. Solo el propietario puede actualizar su bot.
    
    Campos editables:
    - name: Cambiar nombre del bot
    - description: Descripción del bot
    - systemPrompt: Instrucciones para el LLM (comportamiento del bot)
    - llmProfileId: Cambiar proveedor de IA (OpenAI, Gemini, Anthropic)
    - vectorstoreProfileId: Configurar RAG y embeddings
    - uiProfileId: Personalizar widget (tema, posición, comportamiento)
    - useVectorstore: Activar/desactivar RAG
    - isActive: Activar/desactivar bot
    - settings: Configuraciones adicionales (welcomeMessage, límites, etc.)
    
    Nota: El ownerId NO puede ser modificado.`
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Bot actualizado exitosamente',
    schema: {
      example: {
        id: 'bot_abc123',
        name: 'Asistente Ventas Pro',
        description: 'Bot especializado en ventas',
        systemPrompt: 'Eres un experto en ventas...',
        llmProfileId: 'profile_llm_123',
        vectorstoreProfileId: 'profile_vs_456',
        uiProfileId: 'profile_ui_789',
        useVectorstore: true,
        isActive: true,
        ownerId: 'user_xyz',
        settings: {
          welcomeMessage: '¡Hola! ¿En qué puedo ayudarte?'
        },
        updatedAt: '2024-01-02T00:00:00Z'
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos (UUIDs incorrectos, campos demasiado largos)' })
  @ApiResponse({ status: 403, description: 'Acceso denegado - No eres el propietario del bot' })
  @ApiResponse({ status: 404, description: 'Bot no encontrado' })
  update(
    @Param('id') id: string,
    @Body() updateBotDto: UpdateBotDto,
    @UserId() userId: string,
  ) {
    this.logger.log(`Actualizando bot ${id} para usuario: ${userId}`);
    return this.botsService.update(id, updateBotDto, userId);
  }

  /**
   * Eliminar un bot
   */
  @Delete(':id')
  @Auth({ ownership: { resourceType: 'bot', paramName: 'id' } })
  @ApiOperation({ summary: 'Eliminar un bot por ID' })
  remove(@Param('id') id: string, @UserId() userId: string) {
    this.logger.log(`Eliminando bot ${id} para usuario: ${userId}`);
    return this.botsService.remove(id, userId);
  }
}