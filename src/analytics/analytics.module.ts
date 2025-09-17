import { Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { MetricsAggregationService } from './services/metrics-aggregation.service';
import { FirebaseModule } from '../firebase/firebase.module';
import { AuthModule } from '../auth/auth.module';

/**
 * Módulo de analytics y métricas
 * Maneja eventos, agregación de datos y reportes
 */
@Module({
  imports: [FirebaseModule, AuthModule],
  providers: [
    AnalyticsService,
    MetricsAggregationService,
  ],
  controllers: [AnalyticsController],
  exports: [
    AnalyticsService,
    MetricsAggregationService,
  ],
})
export class AnalyticsModule {}
