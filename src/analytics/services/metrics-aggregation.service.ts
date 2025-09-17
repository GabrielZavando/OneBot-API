import { Injectable } from '@nestjs/common';
import { FirebaseService } from '../../firebase/firebase.service';
import { DailyMetrics, MonthlyMetrics, AnalyticsEvent } from '../interfaces/analytics.interface';
import { Timestamp, FieldValue, DocumentSnapshot } from 'firebase-admin/firestore';

/**
 * Servicio para agregación de métricas
 */
@Injectable()
export class MetricsAggregationService {
  constructor(private readonly firebase: FirebaseService) {}

  /**
   * Agregar evento a métricas diarias
   */
  async aggregateEvent(event: AnalyticsEvent): Promise<void> {
    const date = new Date(event.timestamp as Date);
    const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
    
    const dailyMetricsId = `${event.uid}_${dateKey}${event.botId ? `_${event.botId}` : ''}`;
    const dailyMetricsRef = this.firebase.getFirestore()
      .collection('daily_metrics')
      .doc(dailyMetricsId);

    const updateData: any = {
      uid: event.uid,
      date: dateKey,
      updatedAt: Timestamp.fromDate(new Date()),
    };

    if (event.botId) {
      updateData.botId = event.botId;
    }

    // Agregar métricas según el tipo de evento
    switch (event.eventType) {
      case 'conversation_started':
        updateData['conversations.total'] = FieldValue.increment(1);
        updateData['conversations.new'] = FieldValue.increment(1);
        break;

      case 'message_sent':
        updateData['messages.total'] = FieldValue.increment(1);
        
        if (event.data.role) {
          updateData[`messages.${event.data.role}`] = FieldValue.increment(1);
        }

        if (event.data.tokenUsage) {
          updateData['tokens.total'] = FieldValue.increment(event.data.tokenUsage.total);
          updateData['tokens.prompt'] = FieldValue.increment(event.data.tokenUsage.prompt);
          updateData['tokens.completion'] = FieldValue.increment(event.data.tokenUsage.completion);
        }

        if (event.data.cost) {
          updateData['costs.total'] = FieldValue.increment(event.data.cost);
          updateData['costs.llm'] = FieldValue.increment(event.data.cost);
        }

        if (event.data.responseTime) {
          updateData['performance.totalRequests'] = FieldValue.increment(1);
          // Para response time promedio, necesitamos recalcular
          await this.updateAverageResponseTime(dailyMetricsRef, event.data.responseTime);
        }
        break;

      case 'rag_query':
        updateData['rag.queries'] = FieldValue.increment(1);
        
        if (event.data.ragData) {
          if (event.data.ragData.success) {
            updateData['rag.hits'] = FieldValue.increment(1);
          } else {
            updateData['rag.misses'] = FieldValue.increment(1);
          }
          
          updateData['rag.documentsRetrieved'] = FieldValue.increment(event.data.ragData.documentsFound);
          
          // Para avg retrieval time, necesitamos recalcular
          await this.updateAverageRetrievalTime(dailyMetricsRef, event.data.ragData.retrievalTime);
        }
        break;

      case 'error':
        updateData['performance.totalRequests'] = FieldValue.increment(1);
        // Error rate se calcula después
        break;
    }

    await dailyMetricsRef.set(updateData, { merge: true });

    // También agregar a métricas mensuales
    await this.aggregateToMonthly(event, date);
  }

  /**
   * Agregar a métricas mensuales
   */
  private async aggregateToMonthly(event: AnalyticsEvent, date: Date): Promise<void> {
    const monthKey = date.toISOString().substring(0, 7); // YYYY-MM
    const monthlyMetricsId = `${event.uid}_${monthKey}${event.botId ? `_${event.botId}` : ''}`;
    
    const monthlyMetricsRef = this.firebase.getFirestore()
      .collection('monthly_metrics')
      .doc(monthlyMetricsId);

    const updateData: any = {
      uid: event.uid,
      month: monthKey,
      updatedAt: Timestamp.fromDate(new Date()),
    };

    if (event.botId) {
      updateData.botId = event.botId;
    }

    // Incrementar contadores básicos
    switch (event.eventType) {
      case 'conversation_started':
        updateData['summary.conversations'] = FieldValue.increment(1);
        break;

      case 'message_sent':
        updateData['summary.messages'] = FieldValue.increment(1);
        
        if (event.data.tokenUsage) {
          updateData['summary.tokens'] = FieldValue.increment(event.data.tokenUsage.total);
        }

        if (event.data.cost) {
          updateData['summary.cost'] = FieldValue.increment(event.data.cost);
        }

        if (event.data.llmData) {
          const provider = event.data.llmData.provider;
          updateData[`llmProviders.${provider}.requests`] = FieldValue.increment(1);
          
          if (event.data.tokenUsage) {
            updateData[`llmProviders.${provider}.tokens`] = FieldValue.increment(event.data.tokenUsage.total);
          }
          
          if (event.data.cost) {
            updateData[`llmProviders.${provider}.cost`] = FieldValue.increment(event.data.cost);
          }
        }
        break;

      case 'rag_query':
        updateData['ragPerformance.totalQueries'] = FieldValue.increment(1);
        
        if (event.data.ragData?.success) {
          // Success rate se recalcula después
        }
        break;
    }

    await monthlyMetricsRef.set(updateData, { merge: true });
  }

  /**
   * Actualizar tiempo de respuesta promedio
   */
  private async updateAverageResponseTime(ref: any, newResponseTime: number): Promise<void> {
    await this.firebase.getFirestore().runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      const data = (doc as any).exists ? (doc as any).data() : {};
      
      const currentTotal = data?.performance?.totalRequests || 0;
      const currentAvg = data?.performance?.avgResponseTime || 0;
      
      // Calcular nuevo promedio
      const newTotal = currentTotal + 1;
      const newAvg = ((currentAvg * currentTotal) + newResponseTime) / newTotal;
      
      transaction.set(ref, {
        'performance.avgResponseTime': newAvg,
      }, { merge: true });
    });
  }

  /**
   * Actualizar tiempo de recuperación promedio
   */
  private async updateAverageRetrievalTime(ref: any, newRetrievalTime: number): Promise<void> {
    await this.firebase.getFirestore().runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      const data = (doc as any).exists ? (doc as any).data() : {};
      
      const currentQueries = data?.rag?.queries || 0;
      const currentAvg = data?.rag?.avgRetrievalTime || 0;
      
      // Calcular nuevo promedio
      const newTotal = currentQueries + 1;
      const newAvg = ((currentAvg * currentQueries) + newRetrievalTime) / newTotal;
      
      transaction.set(ref, {
        'rag.avgRetrievalTime': newAvg,
      }, { merge: true });
    });
  }

  /**
   * Recalcular métricas derivadas (ejecutar periódicamente)
   */
  async recalculateDerivedMetrics(date: string): Promise<void> {
    const snapshot = await this.firebase.getFirestore()
      .collection('daily_metrics')
      .where('date', '==', date)
      .get();

    const batch = this.firebase.getFirestore().batch();

    for (const doc of snapshot.docs) {
      const data = doc.data() as DailyMetrics;
      const updateData: any = {};

      // Calcular error rate
      const totalRequests = data.performance?.totalRequests || 0;
      if (totalRequests > 0) {
        // Contar errores del día
        const errorEvents = await this.getErrorCount(data.uid, date, data.botId);
        updateData['performance.errorRate'] = (errorEvents / totalRequests) * 100;
      }

      if (Object.keys(updateData).length > 0) {
        batch.update(doc.ref, updateData);
      }
    }

    await batch.commit();
  }

  /**
   * Obtener conteo de errores para un día
   */
  private async getErrorCount(uid: string, date: string, botId?: string): Promise<number> {
    const startDate = new Date(date + 'T00:00:00Z');
    const endDate = new Date(date + 'T23:59:59Z');

    let query = this.firebase.getFirestore()
      .collection('analytics_events')
      .where('uid', '==', uid)
      .where('eventType', '==', 'error')
      .where('timestamp', '>=', Timestamp.fromDate(startDate))
      .where('timestamp', '<=', Timestamp.fromDate(endDate));

    if (botId) {
      query = query.where('botId', '==', botId);
    }

    const snapshot = await query.get();
    return snapshot.size;
  }

  /**
   * Limpiar métricas antiguas (ejecutar periódicamente)
   */
  async cleanupOldMetrics(retentionDays = 90): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    const cutoffString = cutoffDate.toISOString().split('T')[0];

    // Limpiar eventos antiguos
    const eventsSnapshot = await this.firebase.getFirestore()
      .collection('analytics_events')
      .where('timestamp', '<', Timestamp.fromDate(cutoffDate))
      .limit(500) // Procesar en lotes
      .get();

    if (!eventsSnapshot.empty) {
      const batch = this.firebase.getFirestore().batch();
      eventsSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }

    // Limpiar métricas diarias antiguas
    const dailySnapshot = await this.firebase.getFirestore()
      .collection('daily_metrics')
      .where('date', '<', cutoffString)
      .limit(500)
      .get();

    if (!dailySnapshot.empty) {
      const batch = this.firebase.getFirestore().batch();
      dailySnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }
  }
}