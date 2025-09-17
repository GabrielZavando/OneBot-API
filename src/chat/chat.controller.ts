import { Controller, Post, Get, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { ChatMessageDto } from './dto/chat.dto';
import { ChatMessageRequest } from './interfaces/chat.interface';

@Controller('chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('message')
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

  @Get('conversation/:conversationId/history')
  async getChatHistory(@Param('conversationId') conversationId: string, @Req() req: any) {
    const uid = req.user?.uid;
    return this.chatService.getChatHistory(uid, conversationId);
  }

  @Post('conversation')
  async createConversation(@Body() body: { botId: string; title?: string }, @Req() req: any) {
    const uid = req.user?.uid;
    return this.chatService.createConversation(uid, body.botId, body.title);
  }
}