import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { Auth } from '../../auth/decorators/auth.decorator';
import { ROLES } from '../constants';
import { ResilienceService } from '../utils/resilience.service';
import { CircuitBreakerService } from '../utils/circuit-breaker.service';

@ApiTags('System Metrics')
@ApiBearerAuth()
@Controller('system/metrics')
@UseGuards(AuthGuard)
export class MetricsController {
  constructor(
    private readonly resilienceService: ResilienceService,
    private readonly circuitBreakerService: CircuitBreakerService,
  ) {}

  @Get('resilience')
  @Auth({ roles: [ROLES.Admin] })
  @ApiOperation({ 
    summary: 'Obtener métricas de resiliencia',
    description: 'Obtiene métricas de todos los servicios (circuit breakers, retries, etc.)'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Métricas obtenidas exitosamente',
    schema: {
      type: 'object',
      properties: {
        services: {
          type: 'object',
          additionalProperties: {
            type: 'object',
            properties: {
              circuitBreaker: {
                type: 'object',
                properties: {
                  state: { type: 'string', enum: ['CLOSED', 'OPEN', 'HALF_OPEN'] },
                  failures: { type: 'number' },
                  successes: { type: 'number' },
                  requests: { type: 'number' },
                }
              },
              retries: {
                type: 'object',
                properties: {
                  totalOperations: { type: 'number' },
                  successfulOperations: { type: 'number' },
                  failedOperations: { type: 'number' },
                  totalRetries: { type: 'number' },
                  averageRetryCount: { type: 'number' },
                }
              }
            }
          }
        },
        healthStatus: {
          type: 'object',
          additionalProperties: {
            type: 'string',
            enum: ['healthy', 'degraded', 'unhealthy']
          }
        }
      }
    }
  })
  getResilienceMetrics() {
    return {
      services: this.resilienceService.getAllMetrics(),
      healthStatus: this.resilienceService.getHealthStatus(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('resilience/:serviceName')
  @Auth({ roles: [ROLES.Admin] })
  @ApiOperation({ 
    summary: 'Obtener métricas de un servicio específico',
    description: 'Obtiene métricas de resiliencia de un servicio en particular'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Métricas del servicio obtenidas exitosamente' 
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Servicio no encontrado' 
  })
  getServiceMetrics(@Param('serviceName') serviceName: string) {
    const metrics = this.resilienceService.getServiceMetrics(serviceName);
    if (!metrics) {
      return { 
        error: 'Service not found',
        availableServices: Object.keys(this.resilienceService.getAllMetrics()),
      };
    }
    
    return {
      serviceName,
      metrics,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('resilience/reset')
  @Auth({ roles: [ROLES.Admin] })
  @ApiOperation({ 
    summary: 'Resetear todas las métricas de resiliencia',
    description: 'Resetea todas las métricas y circuit breakers del sistema'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Métricas reseteadas exitosamente' 
  })
  resetAllMetrics() {
    this.resilienceService.resetAllMetrics();
    return {
      message: 'Todas las métricas de resiliencia han sido reseteadas',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('resilience/:serviceName/reset')
  @Auth({ roles: [ROLES.Admin] })
  @ApiOperation({ 
    summary: 'Resetear métricas de un servicio específico',
    description: 'Resetea las métricas y circuit breaker de un servicio en particular'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Métricas del servicio reseteadas exitosamente' 
  })
  resetServiceMetrics(@Param('serviceName') serviceName: string) {
    this.resilienceService.resetServiceMetrics(serviceName);
    return {
      message: `Métricas del servicio '${serviceName}' han sido reseteadas`,
      serviceName,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('circuit-breakers')
  @Auth({ roles: [ROLES.Admin] })
  @ApiOperation({ 
    summary: 'Obtener estado de todos los circuit breakers',
    description: 'Obtiene el estado actual de todos los circuit breakers'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Estados de circuit breakers obtenidos exitosamente' 
  })
  getCircuitBreakerStates() {
    return {
      circuitBreakers: this.circuitBreakerService.getAllMetrics(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health')
  @ApiOperation({ 
    summary: 'Check de salud del sistema',
    description: 'Obtiene el estado general de salud del sistema basado en métricas de resiliencia'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Estado de salud obtenido exitosamente',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['healthy', 'degraded', 'unhealthy'] },
        services: {
          type: 'object',
          additionalProperties: {
            type: 'string',
            enum: ['healthy', 'degraded', 'unhealthy']
          }
        },
        summary: {
          type: 'object',
          properties: {
            total: { type: 'number' },
            healthy: { type: 'number' },
            degraded: { type: 'number' },
            unhealthy: { type: 'number' },
          }
        }
      }
    }
  })
  getSystemHealth() {
    const healthStatus = this.resilienceService.getHealthStatus();
    const services = Object.values(healthStatus);
    
    const summary = {
      total: services.length,
      healthy: services.filter(s => s === 'healthy').length,
      degraded: services.filter(s => s === 'degraded').length,
      unhealthy: services.filter(s => s === 'unhealthy').length,
    };

    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    
    if (summary.unhealthy > 0) {
      overallStatus = 'unhealthy';
    } else if (summary.degraded > 0) {
      overallStatus = 'degraded';
    }

    return {
      status: overallStatus,
      services: healthStatus,
      summary,
      timestamp: new Date().toISOString(),
    };
  }
}