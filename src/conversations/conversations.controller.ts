import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AddMessageDto } from './dto/add-message.dto';
import { QueryHistoryDto } from './dto/query-history.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';
import { LlmService } from '../llm/llm.service';
import { VectorstoreService } from '../vectorstore/vectorstore.service';

@ApiTags('conversations')
@ApiBearerAuth()
@Controller('conversations')
export class ConversationsController {
  constructor(
    private readonly service: ConversationsService,
    private readonly llm: LlmService,
    private readonly vectorstore: VectorstoreService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear conversación' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  create(@Req() req: any, @Body() dto: CreateConversationDto) {
    const uid = req.user?.uid;
    return this.service.create(uid, dto);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Añadir mensaje a una conversación (opcionalmente invoca LLM y RAG)' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin], ownership: 'id' })
  async addMessage(@Req() req: any, @Param('id') id: string, @Body() dto: AddMessageDto) {
    const uid = req.user?.uid;
    const saved = await this.service.addMessage(uid, id, { role: dto.role ?? 'user', content: dto.content, metadata: dto.metadata });

    // Integración básica con LLM: si el rol es 'user', generar respuesta automática
    if ((dto.role ?? 'user') === 'user') {
      const history = await this.service.history(uid, id);
      const prompt = history.map((m) => `${m.role}: ${m.content}`).join('\n');

      // RAG opcional: buscar contexto similar si vectorstore habilitado
      let context = '';
      try {
        const queryVec = saved.metadata?.vector as number[] | undefined;
        if (queryVec) {
          const res = await this.vectorstore.query({ vector: queryVec, topK: 3 });
          context = res.matches.map((m) => JSON.stringify(m.payload)).join('\n');
        }
      } catch {}

      const answer = await this.llm.generate(`${context ? `Contexto:\n${context}\n\n` : ''}Conversación:\n${prompt}\n\nassistant:`);
      await this.service.addMessage(uid, id, { role: 'assistant', content: answer.text, metadata: { provider: 'llm' } });
    }

    return saved;
  }

  @Get('me')
  @ApiOperation({ summary: 'Listar conversaciones del usuario' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  listMine(@Req() req: any, @Query() q: QueryHistoryDto) {
    const uid = req.user?.uid;
    return this.service.listByUid(uid, q.botId, q.limit ?? 20);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Historial de mensajes por conversación' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin], ownership: 'id' })
  history(@Req() req: any, @Param('id') id: string) {
    const uid = req.user?.uid;
    return this.service.history(uid, id);
  }
}
