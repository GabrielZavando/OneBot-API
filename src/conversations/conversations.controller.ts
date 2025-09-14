import { Body, Controller, Get, Param, Post, Query, Req, Res, Sse } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiBody } from '@nestjs/swagger';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AddMessageDto } from './dto/add-message.dto';
import { QueryHistoryDto } from './dto/query-history.dto';
import { ChatMessageDto, ChatResponseDto } from './dto/chat-message.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';
import { LlmService } from '../llm/llm.service';
import { VectorstoreService } from '../vectorstore/vectorstore.service';
import { ChatbotsService } from '../chatbots/chatbots.service';
import { Response } from 'express';
import { Observable } from 'rxjs';

@ApiTags('conversations')
@ApiBearerAuth()
@Controller('conversations')
export class ConversationsController {
  constructor(
    private readonly service: ConversationsService,
    private readonly llm: LlmService,
    private readonly vectorstore: VectorstoreService,
    private readonly chatbots: ChatbotsService,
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

  @Post('chat')
  @ApiOperation({ summary: 'Chat con un chatbot (soporte para streaming)' })
  @ApiBody({ type: ChatMessageDto })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async chat(@Req() req: any, @Body() dto: ChatMessageDto, @Res() res: Response) {
    const uid = req.user?.uid;

    // Obtener configuración del chatbot
    const chatbot = await this.chatbots.findOne(dto.chatbotId);
    if (!chatbot) {
      return res.status(404).json({ error: 'Chatbot no encontrado' });
    }

    // Crear o usar conversación existente
    let conversationId = dto.conversationId;
    if (!conversationId) {
      const conversation = await this.service.create(uid, {
        botId: dto.chatbotId,
        title: dto.message.substring(0, 50) + '...',
        metadata: dto.metadata
      });
      conversationId = conversation.id;
    }

    // Guardar mensaje del usuario
    const userMessage = await this.service.addMessage(uid, conversationId, {
      role: 'user',
      content: dto.message,
      metadata: dto.metadata
    });

    // Preparar contexto RAG si vectorstore está habilitado
    let context = '';
    if (chatbot.vectorstore?.enabled) {
      try {
        const queryVec = userMessage.metadata?.vector as number[] | undefined;
        if (queryVec) {
          const ragResult = await this.vectorstore.query({ vector: queryVec, topK: 3 }, {
            collection: chatbot.vectorstore.collection,
            vectorSize: chatbot.vectorstore.vectorSize,
          });
          context = ragResult.matches.map(m => JSON.stringify(m.payload)).join('\n');
        }
      } catch (error) {
        console.warn('Error en RAG:', error.message);
      }
    }

    // Preparar prompt con historial
    const history = await this.service.history(uid, conversationId);
    const messages = history.slice(-10); // Últimos 10 mensajes
    const prompt = messages.map(m => `${m.role}: ${m.content}`).join('\n');
    const fullPrompt = `${chatbot.systemPrompt}\n\n${context ? `Contexto:\n${context}\n\n` : ''}Conversación:\n${prompt}\n\nassistant:`;

    // Preparar opciones LLM basadas en la configuración del chatbot
    const llmOptions = {
      stream: dto.stream || chatbot.providerConfig?.stream || false,
      temperature: chatbot.providerConfig?.temperature,
      maxTokens: chatbot.providerConfig?.maxTokens,
      model: chatbot.providerConfig?.model,
      ...chatbot.providerConfig
    };

    if (dto.stream && this.llm.supportsStreaming()) {
      // Streaming response
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

      let fullResponse = '';
      let messageId: string | undefined;

      try {
        for await (const chunk of this.llm.generateStream(fullPrompt, llmOptions)) {
          fullResponse += chunk.delta;
          
          const sseData = {
            conversationId,
            messageId: messageId || 'pending',
            delta: chunk.delta,
            done: chunk.done,
            usage: chunk.usage
          };

          res.write(`data: ${JSON.stringify(sseData)}\n\n`);

          if (chunk.done) {
            // Guardar respuesta completa
            const assistantMessage = await this.service.addMessage(uid, conversationId, {
              role: 'assistant',
              content: fullResponse,
              metadata: { 
                provider: chatbot.llmProvider,
                usage: chunk.usage,
                chatbotId: dto.chatbotId
              }
            });
            messageId = assistantMessage.id;

            // Enviar mensaje final con ID
            res.write(`data: ${JSON.stringify({
              ...sseData,
              messageId,
              response: fullResponse
            })}\n\n`);
          }
        }
      } catch (error) {
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      }

      res.end();
    } else {
      // Non-streaming response
      try {
        const llmResponse = await this.llm.generate(fullPrompt, llmOptions);
        
        const assistantMessage = await this.service.addMessage(uid, conversationId, {
          role: 'assistant',
          content: llmResponse.text,
          metadata: { 
            provider: chatbot.llmProvider,
            usage: llmResponse.usage,
            chatbotId: dto.chatbotId
          }
        });

        const response: ChatResponseDto = {
          conversationId,
          messageId: assistantMessage.id,
          response: llmResponse.text,
          usage: llmResponse.usage,
          metadata: assistantMessage.metadata
        };

        res.json(response);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    }
  }
}
