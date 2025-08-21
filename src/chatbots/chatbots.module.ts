import { Module } from '@nestjs/common';
import { ChatbotsService } from './chatbots.service';
import { ChatbotsController } from './chatbots.controller';

@Module({
  providers: [ChatbotsService],
  controllers: [ChatbotsController],
  exports: [ChatbotsService],
})
export class ChatbotsModule {}
