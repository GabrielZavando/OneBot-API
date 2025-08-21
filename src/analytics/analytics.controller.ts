import { Controller, Get } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly svc: AnalyticsService) {}

  @Get('metrics')
  @Auth({ roles: [ROLES.Admin] })
  async metrics() {
    return this.svc.metrics();
  }
}
