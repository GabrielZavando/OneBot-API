import { Controller, Post, Get, Body, Param, UseGuards, Req, Res, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { ChatMessageDto } from './dto/chat.dto';
import { ChatMessageRequest, ChatStreamRequest } from './interfaces/chat.interface';

@ApiTags('Chat')
@ApiBearerAuth()
@Controller('chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('message')
  @ApiOperation({ 
    summary: 'Procesar mensaje de chat',
    description: 'Procesa un mensaje de usuario y devuelve la respuesta del bot con métricas detalladas'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Mensaje procesado exitosamente',
    schema: {
      type: 'object',
      properties: {
        conversationId: { type: 'string' },
        userMessageId: { type: 'string' },
        assistantMessageId: { type: 'string' },
        response: { type: 'string' },
        usedRag: { type: 'boolean' },
        metrics: {
          type: 'object',
          properties: {
            totalTime: { type: 'number' },
            ragTime: { type: 'number' },
            llmTime: { type: 'number' },
            tokenUsage: {
              type: 'object',
              properties: {
                promptTokens: { type: 'number' },
                completionTokens: { type: 'number' },
                totalTokens: { type: 'number' },
              }
            },
            estimatedCost: { type: 'number' },
          }
        },
        metadata: {
          type: 'object',
          properties: {
            llmProvider: { type: 'string' },
            llmModel: { type: 'string' },
            documentsRetrieved: { type: 'number' },
          }
        }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Error en la validación de datos' })
  @ApiResponse({ status: 404, description: 'Bot no encontrado' })
  async sendMessage(@Body() body: ChatMessageDto, @Req() req: any) {
    const uid = req.user?.uid;
    
    const request: ChatMessageRequest = {
      botId: body.botId,
      conversationId: body.conversationId,
      message: body.message,
      context: body.context,
      overrides: body.overrides,
    };

    return this.chatService.processMessage(uid, request);
  }

  @Post('message/stream')
  @ApiOperation({ 
    summary: 'Procesar mensaje con streaming',
    description: 'Procesa un mensaje y devuelve la respuesta en streaming usando Server-Sent Events (SSE)'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Stream iniciado exitosamente',
    headers: {
      'Content-Type': { description: 'text/event-stream' },
      'Cache-Control': { description: 'no-cache' },
      'Connection': { description: 'keep-alive' },
    }
  })
  @ApiBody({
    type: ChatMessageDto,
    description: 'Datos del mensaje para procesar en streaming',
  })
  async sendMessageStream(
    @Body() body: ChatMessageDto & { stream: true },
    @Req() req: any,
    @Res() res: Response,
    @Headers('accept') accept: string,
  ) {
    const uid = req.user?.uid;

    const request: ChatStreamRequest = {
      botId: body.botId,
      conversationId: body.conversationId,
      message: body.message,
      context: body.context,
      overrides: body.overrides,
      stream: true,
    };

    // Configurar SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    });

    try {
      const streamObservable = await this.chatService.processMessageStream(uid, request);
      
      streamObservable.subscribe({
        next: (chunk) => {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        },
        error: (error) => {
          res.write(`data: ${JSON.stringify({
            type: 'error',
            error: {
              message: error.message,
              code: 'STREAM_ERROR',
            },
          })}\n\n`);
          res.end();
        },
        complete: () => {
          res.end();
        },
      });
    } catch (error) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: {
          message: error.message,
          code: 'INITIALIZATION_ERROR',
        },
      })}\n\n`);
      res.end();
    }
  }

  @Get('conversation/:conversationId/history')
  @ApiOperation({ 
    summary: 'Obtener historial de chat',
    description: 'Obtiene el historial de mensajes de una conversación específica'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Historial obtenido exitosamente',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          role: { type: 'string', enum: ['user', 'assistant', 'system'] },
          content: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          metadata: { type: 'object' },
        }
      }
    }
  })
  async getChatHistory(@Param('conversationId') conversationId: string, @Req() req: any) {
    const uid = req.user?.uid;
    return this.chatService.getChatHistory(uid, conversationId);
  }

  @Post('conversation')
  @ApiOperation({ 
    summary: 'Crear nueva conversación',
    description: 'Crea una nueva conversación para un bot específico'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Conversación creada exitosamente',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        uid: { type: 'string' },
        botId: { type: 'string' },
        title: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
      }
    }
  })
  async createConversation(@Body() body: { botId: string; title?: string }, @Req() req: any) {
    const uid = req.user?.uid;
    const conversationId = await this.chatService.createConversation(uid, body.botId, body.title);
    return { id: conversationId, uid, botId: body.botId, title: body.title || 'Nueva conversación' };
  }
}