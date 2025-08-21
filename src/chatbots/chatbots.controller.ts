import { Controller, Get } from '@nestjs/common';
import { ChatbotsService } from './chatbots.service';

@Controller('chatbots')
export class ChatbotsController {
  constructor(private readonly svc: ChatbotsService) {}

  @Get('hello')
  hello() {
    return this.svc.getHello();
  }
}
