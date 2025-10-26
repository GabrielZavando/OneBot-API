import { FirebaseTimestamp } from './timestamp.utils';

/**
 * Utility types para validaciones de interfaces
 */

// Validaciones básicas
export type NonEmptyString = string & { readonly __brand: 'NonEmptyString' };
export type EmailString = string & { readonly __brand: 'EmailString' };
export type UrlString = string & { readonly __brand: 'UrlString' };

// Validaciones numéricas
export type PositiveNumber = number & { readonly __brand: 'PositiveNumber' };
export type Percentage = number & { readonly __brand: 'Percentage' }; // 0-100
export type Score = number & { readonly __brand: 'Score' }; // 0-1

// Validaciones de longitud
export type MinLength<T extends string, N extends number> = T & { readonly __minLength: N };
export type MaxLength<T extends string, N extends number> = T & { readonly __maxLength: N };

// Función helper para validar strings no vacíos
export function validateNonEmpty(value: string): NonEmptyString {
  if (!value || value.trim().length === 0) {
    throw new Error('String cannot be empty');
  }
  return value as NonEmptyString;
}

// Función helper para validar emails
export function validateEmail(value: string): EmailString {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) {
    throw new Error('Invalid email format');
  }
  return value as EmailString;
}

// Función helper para validar URLs
export function validateUrl(value: string): UrlString {
  try {
    new URL(value);
    return value as UrlString;
  } catch {
    throw new Error('Invalid URL format');
  }
}

// Función helper para validar números positivos
export function validatePositive(value: number): PositiveNumber {
  if (value <= 0) {
    throw new Error('Number must be positive');
  }
  return value as PositiveNumber;
}

// Función helper para validar porcentajes
export function validatePercentage(value: number): Percentage {
  if (value < 0 || value > 100) {
    throw new Error('Percentage must be between 0 and 100');
  }
  return value as Percentage;
}

// Función helper para validar scores
export function validateScore(value: number): Score {
  if (value < 0 || value > 1) {
    throw new Error('Score must be between 0 and 1');
  }
  return value as Score;
}

// Función helper para validar longitud de strings
export function validateMinLength<T extends string>(value: T, minLength: number): MinLength<T, typeof minLength> {
  if (value.length < minLength) {
    throw new Error(`String must be at least ${minLength} characters long`);
  }
  return value as MinLength<T, typeof minLength>;
}

export function validateMaxLength<T extends string>(value: T, maxLength: number): MaxLength<T, typeof maxLength> {
  if (value.length > maxLength) {
    throw new Error(`String must be at most ${maxLength} characters long`);
  }
  return value as MaxLength<T, typeof maxLength>;
}

// Type guards
export function isNonEmptyString(value: any): value is NonEmptyString {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isEmailString(value: any): value is EmailString {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof value === 'string' && emailRegex.test(value);
}

export function isUrlString(value: any): value is UrlString {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function isPositiveNumber(value: any): value is PositiveNumber {
  return typeof value === 'number' && value > 0;
}

export function isPercentage(value: any): value is Percentage {
  return typeof value === 'number' && value >= 0 && value <= 100;
}

export function isScore(value: any): value is Score {
  return typeof value === 'number' && value >= 0 && value <= 1;
}