import { Injectable } from '@nestjs/common';

@Injectable()
export class ChatbotsService {
  getHello() {
    return 'Hello from ChatbotsService';
  }
}
