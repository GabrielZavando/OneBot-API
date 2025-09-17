import { Injectable } from '@nestjs/common';

/**
 * Servicio para utilidades de fecha y tiempo
 */
@Injectable()
export class DateUtilsService {
  
  /**
   * Normaliza una fecha a formato ISO string
   */
  normalizeDate(date: Date | string | number): string {
    return new Date(date).toISOString();
  }

  /**
   * Obtiene el inicio del día en UTC
   */
  getStartOfDay(date: Date | string = new Date()): Date {
    const d = new Date(date);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  /**
   * Obtiene el final del día en UTC
   */
  getEndOfDay(date: Date | string = new Date()): Date {
    const d = new Date(date);
    d.setUTCHours(23, 59, 59, 999);
    return d;
  }

  /**
   * Obtiene el inicio del mes en UTC
   */
  getStartOfMonth(date: Date | string = new Date()): Date {
    const d = new Date(date);
    d.setUTCDate(1);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  /**
   * Obtiene el final del mes en UTC
   */
  getEndOfMonth(date: Date | string = new Date()): Date {
    const d = new Date(date);
    d.setUTCMonth(d.getUTCMonth() + 1, 0);
    d.setUTCHours(23, 59, 59, 999);
    return d;
  }

  /**
   * Formatea una fecha para mostrar
   */
  formatDate(date: Date | string, format: 'date' | 'datetime' | 'time' = 'datetime'): string {
    const d = new Date(date);
    
    switch (format) {
      case 'date':
        return d.toISOString().split('T')[0];
      case 'time':
        return d.toISOString().split('T')[1].split('.')[0];
      case 'datetime':
      default:
        return d.toISOString().replace('T', ' ').split('.')[0];
    }
  }

  /**
   * Calcula la diferencia en milisegundos entre dos fechas
   */
  getDiffInMs(start: Date | string, end: Date | string = new Date()): number {
    return new Date(end).getTime() - new Date(start).getTime();
  }

  /**
   * Calcula la diferencia en segundos entre dos fechas
   */
  getDiffInSeconds(start: Date | string, end: Date | string = new Date()): number {
    return Math.floor(this.getDiffInMs(start, end) / 1000);
  }
}