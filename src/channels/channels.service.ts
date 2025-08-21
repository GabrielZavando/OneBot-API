import { Injectable } from '@nestjs/common';

@Injectable()
export class ChannelsService {
  ping() {
    return { ok: true, service: 'channels' };
  }
}
