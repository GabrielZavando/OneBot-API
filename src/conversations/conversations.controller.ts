import { Body, Controller, Get, Param, Post, Query, Req, Put, Delete } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto, SendMessageDto, UpdateConversationDto } from './dto/conversation.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../core/constants';

@ApiTags('conversations')
@ApiBearerAuth()
@Controller('conversations')
export class ConversationsController {
  constructor(
    private readonly conversationsService: ConversationsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear nueva conversación' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async create(@Req() req: any, @Body() dto: CreateConversationDto) {
    const uid = req.user?.uid;
    return this.conversationsService.create(uid, dto);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Enviar mensaje en conversación' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async sendMessage(
    @Req() req: any,
    @Param('id') conversationId: string,
    @Body() dto: SendMessageDto
  ) {
    const uid = req.user?.uid;
    return this.conversationsService.sendMessage(uid, conversationId, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar conversación' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async update(
    @Req() req: any,
    @Param('id') conversationId: string,
    @Body() dto: UpdateConversationDto
  ) {
    const uid = req.user?.uid;
    return this.conversationsService.update(uid, conversationId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener conversación por ID' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async findById(@Req() req: any, @Param('id') conversationId: string) {
    const uid = req.user?.uid;
    return this.conversationsService.findById(uid, conversationId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar conversaciones del usuario' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async findByUser(
    @Req() req: any,
    @Query('botId') botId?: string,
    @Query('limit') limit?: number
  ) {
    const uid = req.user?.uid;
    return this.conversationsService.findByUser(uid, botId, limit);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Obtener historial de mensajes' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getHistory(
    @Req() req: any,
    @Param('id') conversationId: string,
    @Query('limit') limit?: number
  ) {
    const uid = req.user?.uid;
    return this.conversationsService.getHistory(uid, conversationId, limit);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar conversación' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async delete(@Req() req: any, @Param('id') conversationId: string) {
    const uid = req.user?.uid;
    await this.conversationsService.delete(uid, conversationId);
    return { message: 'Conversation deleted successfully' };
  }

  @Get(':id/metrics')
  @ApiOperation({ summary: 'Obtener métricas de conversación' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getMetrics(@Req() req: any, @Param('id') conversationId: string) {
    const uid = req.user?.uid;
    return this.conversationsService.getMetrics(uid, conversationId);
  }

  @Get('user/metrics')
  @ApiOperation({ summary: 'Obtener métricas agregadas del usuario' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getUserMetrics(
    @Req() req: any,
    @Query('botId') botId?: string
  ) {
    const uid = req.user?.uid;
    return this.conversationsService.getUserMetrics(uid, botId);
  }
}
