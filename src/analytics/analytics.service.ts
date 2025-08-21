import { Injectable } from '@nestjs/common';

@Injectable()
export class AnalyticsService {
  async metrics() {
    return { queries: 0 };
  }
}
