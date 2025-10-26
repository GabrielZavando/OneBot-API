import * as admin from 'firebase-admin';

/**
 * Tipo unificado para timestamps de Firebase
 * Puede ser Timestamp de Firestore o un objeto serializado
 */
export type FirebaseTimestamp = admin.firestore.Timestamp | {
  seconds: number;
  nanoseconds: number;
} | Date;

/**
 * Convierte cualquier tipo de timestamp a Date
 */
export function toDate(timestamp: FirebaseTimestamp): Date {
  if (timestamp instanceof Date) {
    return timestamp;
  }

  if (timestamp instanceof admin.firestore.Timestamp) {
    return timestamp.toDate();
  }

  // Si es un objeto con seconds/nanoseconds
  if (typeof timestamp === 'object' && 'seconds' in timestamp) {
    return new Date(timestamp.seconds * 1000);
  }

  throw new Error('Invalid timestamp format');
}

/**
 * Convierte cualquier tipo de timestamp a Firestore Timestamp
 */
export function toFirestoreTimestamp(timestamp: FirebaseTimestamp): admin.firestore.Timestamp {
  if (timestamp instanceof admin.firestore.Timestamp) {
    return timestamp;
  }

  if (timestamp instanceof Date) {
    return admin.firestore.Timestamp.fromDate(timestamp);
  }

  // Si es un objeto con seconds/nanoseconds
  if (typeof timestamp === 'object' && 'seconds' in timestamp && 'nanoseconds' in timestamp) {
    return new admin.firestore.Timestamp(timestamp.seconds, timestamp.nanoseconds);
  }

  throw new Error('Invalid timestamp format');
}

/**
 * Formatea timestamp para respuesta API (ISO string)
 */
export function formatForAPI(timestamp: FirebaseTimestamp): string {
  return toDate(timestamp).toISOString();
}

/**
 * Formatea timestamp para display legible
 */
export function formatForDisplay(timestamp: FirebaseTimestamp, locale: string = 'es-ES'): string {
  return toDate(timestamp).toLocaleString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short'
  });
}

/**
 * Timestamp actual
 */
export function now(): admin.firestore.Timestamp {
  return admin.firestore.Timestamp.now();
}

/**
 * Timestamp desde Date
 */
export function fromDate(date: Date): admin.firestore.Timestamp {
  return admin.firestore.Timestamp.fromDate(date);
}