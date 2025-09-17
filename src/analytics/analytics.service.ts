import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { MetricsAggregationService } from './services/metrics-aggregation.service';
import { 
  AnalyticsEvent, 
  DailyMetrics, 
  MonthlyMetrics, 
  AnalyticsSummary,
  AlertConfig 
} from './interfaces/analytics.interface';
import { 
  CreateAnalyticsEventDto, 
  GetMetricsDto, 
  GetEventsDto,
  CreateAlertConfigDto,
  UpdateAlertConfigDto 
} from './dto/analytics.dto';
import { Timestamp } from 'firebase-admin/firestore';

/**
 * Servicio principal de analytics
 * Maneja eventos, métricas agregadas y reportes
 */
@Injectable()
export class AnalyticsService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly metricsAggregation: MetricsAggregationService,
  ) {}

  private get eventsCol() {
    return this.firebase.getFirestore().collection('analytics_events');
  }

  private get dailyMetricsCol() {
    return this.firebase.getFirestore().collection('daily_metrics');
  }

  private get monthlyMetricsCol() {
    return this.firebase.getFirestore().collection('monthly_metrics');
  }

  private get alertConfigsCol() {
    return this.firebase.getFirestore().collection('alert_configs');
  }

  /**
   * Crear evento de analytics
   */
  async createEvent(uid: string, dto: CreateAnalyticsEventDto): Promise<AnalyticsEvent> {
    const now = new Date();
    
    const event: Omit<AnalyticsEvent, 'id'> = {
      uid,
      botId: dto.botId,
      conversationId: dto.conversationId,
      eventType: dto.eventType,
      data: dto.data,
      context: dto.context || {},
      timestamp: now,
    };

    const docRef = await this.eventsCol.add({
      ...event,
      timestamp: Timestamp.fromDate(now),
    });

    const createdEvent: AnalyticsEvent = {
      id: docRef.id,
      ...event,
    };

    // Agregar a métricas en background
    this.metricsAggregation.aggregateEvent(createdEvent).catch(error => {
      console.error('Error aggregating metrics:', error);
    });

    return createdEvent;
  }

  /**
   * Obtener eventos
   */
  async getEvents(uid: string, dto: GetEventsDto): Promise<{
    events: AnalyticsEvent[];
    nextCursor?: string;
  }> {
    let query = this.eventsCol.where('uid', '==', uid);

    if (dto.eventType) {
      query = query.where('eventType', '==', dto.eventType);
    }

    if (dto.botId) {
      query = query.where('botId', '==', dto.botId);
    }

    if (dto.conversationId) {
      query = query.where('conversationId', '==', dto.conversationId);
    }

    if (dto.startDate || dto.endDate) {
      const startDate = dto.startDate ? new Date(dto.startDate) : new Date(0);
      const endDate = dto.endDate ? new Date(dto.endDate) : new Date();
      
      query = query
        .where('timestamp', '>=', Timestamp.fromDate(startDate))
        .where('timestamp', '<=', Timestamp.fromDate(endDate));
    }

    query = query.orderBy('timestamp', 'desc').limit(dto.limit || 50);

    if (dto.cursor) {
      const cursorDoc = await this.eventsCol.doc(dto.cursor).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc);
      }
    }

    const snapshot = await query.get();
    
    const events = snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        timestamp: data.timestamp?.toDate() || data.timestamp,
      };
    });

    const nextCursor = snapshot.docs.length === (dto.limit || 50) 
      ? snapshot.docs[snapshot.docs.length - 1].id 
      : undefined;

    return { events, nextCursor };
  }

  /**
   * Obtener métricas diarias
   */
  async getDailyMetrics(uid: string, dto: GetMetricsDto): Promise<DailyMetrics[]> {
    const { startDate, endDate } = this.calculateDateRange(dto.period, dto.startDate, dto.endDate);
    
    let query = this.dailyMetricsCol
      .where('uid', '==', uid)
      .where('date', '>=', startDate)
      .where('date', '<=', endDate);

    if (dto.botId) {
      query = query.where('botId', '==', dto.botId);
    }

    const snapshot = await query.orderBy('date', 'desc').get();
    
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || data.createdAt,
        updatedAt: data.updatedAt?.toDate() || data.updatedAt,
      };
    });
  }

  /**
   * Obtener métricas mensuales
   */
  async getMonthlyMetrics(uid: string, dto: GetMetricsDto): Promise<MonthlyMetrics[]> {
    const { startMonth, endMonth } = this.calculateMonthRange(dto.period, dto.startDate, dto.endDate);
    
    let query = this.monthlyMetricsCol
      .where('uid', '==', uid)
      .where('month', '>=', startMonth)
      .where('month', '<=', endMonth);

    if (dto.botId) {
      query = query.where('botId', '==', dto.botId);
    }

    const snapshot = await query.orderBy('month', 'desc').get();
    
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || data.createdAt,
        updatedAt: data.updatedAt?.toDate() || data.updatedAt,
      };
    });
  }

  /**
   * Obtener resumen de analytics para dashboard
   */
  async getSummary(uid: string, period: 'today' | 'week' | 'month' | 'year' = 'today', botId?: string): Promise<AnalyticsSummary> {
    const { startDate, endDate } = this.calculateDateRange(period);
    
    // Obtener métricas del período actual
    const currentMetrics = await this.aggregateMetrics(uid, startDate, endDate, botId);
    
    // Obtener métricas del período anterior para comparar
    const { startDate: prevStartDate, endDate: prevEndDate } = this.calculatePreviousPeriod(period);
    const previousMetrics = await this.aggregateMetrics(uid, prevStartDate, prevEndDate, botId);

    // Calcular tendencias
    const trends = this.calculateTrends(currentMetrics, previousMetrics);

    // Obtener distribución horaria (solo para hoy y semana)
    const hourlyDistribution = period === 'today' || period === 'week' 
      ? await this.getHourlyDistribution(uid, startDate, endDate, botId)
      : [];

    // Obtener top days
    const topDays = await this.getTopDays(uid, startDate, endDate, botId);

    // Calcular RAG performance
    const ragPerformance = await this.calculateRagPerformance(uid, startDate, endDate, botId);

    // Generar alertas
    const alerts = await this.generateAlerts(uid, currentMetrics, botId);

    return {
      period,
      uid,
      botId,
      overview: currentMetrics,
      trends,
      topDays,
      hourlyDistribution,
      ragPerformance,
      alerts,
    };
  }

  /**
   * Crear configuración de alerta
   */
  async createAlertConfig(uid: string, dto: CreateAlertConfigDto): Promise<AlertConfig> {
    const now = new Date();
    
    const config: Omit<AlertConfig, 'id'> = {
      uid,
      botId: dto.botId,
      name: dto.name,
      enabled: true,
      conditions: dto.conditions,
      actions: dto.actions,
      triggerCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await this.alertConfigsCol.add({
      ...config,
      createdAt: Timestamp.fromDate(now),
      updatedAt: Timestamp.fromDate(now),
    });

    return {
      id: docRef.id,
      ...config,
    };
  }

  /**
   * Obtener configuraciones de alerta
   */
  async getAlertConfigs(uid: string, botId?: string): Promise<AlertConfig[]> {
    let query = this.alertConfigsCol.where('uid', '==', uid);
    
    if (botId) {
      query = query.where('botId', '==', botId);
    }

    const snapshot = await query.orderBy('updatedAt', 'desc').get();
    
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || data.createdAt,
        updatedAt: data.updatedAt?.toDate() || data.updatedAt,
        lastTriggered: data.lastTriggered?.toDate() || data.lastTriggered,
      };
    });
  }

  /**
   * Calcular rango de fechas
   */
  private calculateDateRange(period?: string, startDate?: string, endDate?: string): { startDate: string; endDate: string } {
    if (period === 'custom' && startDate && endDate) {
      return { startDate, endDate };
    }

    const now = new Date();
    let start: Date;

    switch (period) {
      case 'week':
        start = new Date(now);
        start.setDate(now.getDate() - 7);
        break;
      case 'month':
        start = new Date(now);
        start.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        start = new Date(now);
        start.setFullYear(now.getFullYear() - 1);
        break;
      default: // today
        start = new Date(now);
        start.setHours(0, 0, 0, 0);
        break;
    }

    return {
      startDate: start.toISOString().split('T')[0],
      endDate: now.toISOString().split('T')[0],
    };
  }

  /**
   * Calcular rango de meses
   */
  private calculateMonthRange(period?: string, startDate?: string, endDate?: string): { startMonth: string; endMonth: string } {
    if (period === 'custom' && startDate && endDate) {
      return { 
        startMonth: startDate.substring(0, 7),
        endMonth: endDate.substring(0, 7),
      };
    }

    const now = new Date();
    const endMonth = now.toISOString().substring(0, 7);
    
    let startMonth: string;
    switch (period) {
      case 'year':
        const yearAgo = new Date(now);
        yearAgo.setFullYear(now.getFullYear() - 1);
        startMonth = yearAgo.toISOString().substring(0, 7);
        break;
      default:
        const monthAgo = new Date(now);
        monthAgo.setMonth(now.getMonth() - 6);
        startMonth = monthAgo.toISOString().substring(0, 7);
        break;
    }

    return { startMonth, endMonth };
  }

  /**
   * Métodos auxiliares privados para cálculos específicos
   */
  private async aggregateMetrics(uid: string, startDate: string, endDate: string, botId?: string): Promise<any> {
    // Implementación simplificada - en producción sería más compleja
    return {
      conversations: 0,
      messages: 0,
      tokens: 0,
      cost: 0,
      avgResponseTime: 0,
    };
  }

  private calculateTrends(current: any, previous: any): any {
    // Calcular porcentajes de cambio
    return {
      conversations: this.calculatePercentageChange(current.conversations, previous.conversations),
      messages: this.calculatePercentageChange(current.messages, previous.messages),
      tokens: this.calculatePercentageChange(current.tokens, previous.tokens),
      cost: this.calculatePercentageChange(current.cost, previous.cost),
      responseTime: this.calculatePercentageChange(current.avgResponseTime, previous.avgResponseTime),
    };
  }

  private calculatePercentageChange(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  }

  private calculatePreviousPeriod(period: string): { startDate: string; endDate: string } {
    // Implementación simplificada
    const now = new Date();
    return {
      startDate: now.toISOString().split('T')[0],
      endDate: now.toISOString().split('T')[0],
    };
  }

  private async getHourlyDistribution(uid: string, startDate: string, endDate: string, botId?: string): Promise<any[]> {
    // Implementación para obtener distribución por horas
    return [];
  }

  private async getTopDays(uid: string, startDate: string, endDate: string, botId?: string): Promise<any[]> {
    // Implementación para obtener mejores días
    return [];
  }

  private async calculateRagPerformance(uid: string, startDate: string, endDate: string, botId?: string): Promise<any> {
    // Implementación para calcular performance de RAG
    return {
      totalQueries: 0,
      successRate: 0,
      avgDocuments: 0,
      avgTime: 0,
    };
  }

  private async generateAlerts(uid: string, metrics: any, botId?: string): Promise<any[]> {
    // Implementación para generar alertas basadas en métricas
    return [];
  }
}
