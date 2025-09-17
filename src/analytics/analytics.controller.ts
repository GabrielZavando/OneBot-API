import { Controller, Get, Post, Body, Query, Req, Param, Put, Delete } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../core/constants';
import { 
  CreateAnalyticsEventDto, 
  GetMetricsDto, 
  GetEventsDto,
  CreateAlertConfigDto,
  UpdateAlertConfigDto 
} from './dto/analytics.dto';

/**
 * Controller para analytics y métricas
 */
@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * Crear evento de analytics
   */
  @Post('events')
  @ApiOperation({ summary: 'Crear evento de analytics' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async createEvent(@Req() req: any, @Body() dto: CreateAnalyticsEventDto) {
    const uid = req.user?.uid;
    return this.analyticsService.createEvent(uid, dto);
  }

  /**
   * Obtener eventos de analytics
   */
  @Get('events')
  @ApiOperation({ summary: 'Obtener eventos de analytics' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getEvents(@Req() req: any, @Query() dto: GetEventsDto) {
    const uid = req.user?.uid;
    return this.analyticsService.getEvents(uid, dto);
  }

  /**
   * Obtener métricas diarias
   */
  @Get('metrics/daily')
  @ApiOperation({ summary: 'Obtener métricas diarias' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getDailyMetrics(@Req() req: any, @Query() dto: GetMetricsDto) {
    const uid = req.user?.uid;
    return this.analyticsService.getDailyMetrics(uid, dto);
  }

  /**
   * Obtener métricas mensuales
   */
  @Get('metrics/monthly')
  @ApiOperation({ summary: 'Obtener métricas mensuales' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getMonthlyMetrics(@Req() req: any, @Query() dto: GetMetricsDto) {
    const uid = req.user?.uid;
    return this.analyticsService.getMonthlyMetrics(uid, dto);
  }

  /**
   * Obtener resumen de dashboard
   */
  @Get('summary')
  @ApiOperation({ summary: 'Obtener resumen de analytics para dashboard' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getSummary(
    @Req() req: any,
    @Query('period') period?: 'today' | 'week' | 'month' | 'year',
    @Query('botId') botId?: string
  ) {
    const uid = req.user?.uid;
    return this.analyticsService.getSummary(uid, period, botId);
  }

  /**
   * Crear configuración de alerta
   */
  @Post('alerts')
  @ApiOperation({ summary: 'Crear configuración de alerta' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async createAlert(@Req() req: any, @Body() dto: CreateAlertConfigDto) {
    const uid = req.user?.uid;
    return this.analyticsService.createAlertConfig(uid, dto);
  }

  /**
   * Obtener configuraciones de alerta
   */
  @Get('alerts')
  @ApiOperation({ summary: 'Obtener configuraciones de alerta' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getAlerts(
    @Req() req: any,
    @Query('botId') botId?: string
  ) {
    const uid = req.user?.uid;
    return this.analyticsService.getAlertConfigs(uid, botId);
  }

  /**
   * Métricas globales (solo admin)
   */
  @Get('admin/metrics')
  @ApiOperation({ summary: 'Obtener métricas globales (solo admin)' })
  @Auth({ roles: [ROLES.Admin] })
  async getGlobalMetrics(@Query() dto: GetMetricsDto) {
    // Implementar métricas globales para administradores
    return { message: 'Global metrics endpoint - to be implemented' };
  }

  /**
   * Health check de analytics
   */
  @Get('health')
  @ApiOperation({ summary: 'Health check de analytics' })
  async getHealth() {
    return {
      status: 'ok',
      service: 'analytics',
      timestamp: new Date().toISOString(),
    };
  }
}
