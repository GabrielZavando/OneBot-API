import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PiiRedactionConfig } from '../interfaces/logging.interface';

/**
 * Servicio para redacción de información personal identificable (PII)
 * Protege datos sensibles en logs y trazas
 */
@Injectable()
export class PiiRedactionService {
  private readonly config: PiiRedactionConfig;

  // Patrones regex para detectar PII
  private readonly patterns = {
    email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    phone: /\b(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b/g,
    creditCard: /\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3[0-9]{13}|6(?:011|5[0-9]{2})[0-9]{12})\b/g,
    ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g,
    ip: /\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g,
    // Heurística simple para nombres (palabras capitalizadas comunes)
    names: /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\b/g,
  };

  constructor(private configService: ConfigService) {
    this.config = {
      redactEmails: this.configService.get('PII_REDACT_EMAILS', true),
      redactPhones: this.configService.get('PII_REDACT_PHONES', true),
      redactCreditCards: this.configService.get('PII_REDACT_CREDIT_CARDS', true),
      redactNames: this.configService.get('PII_REDACT_NAMES', false), // Deshabilitado por defecto
      redactIps: this.configService.get('PII_REDACT_IPS', true),
      replacementChar: this.configService.get('PII_REPLACEMENT_CHAR', '*'),
      partialRedaction: this.configService.get('PII_PARTIAL_REDACTION', true),
    };
  }

  /**
   * Redactar PII de un string
   */
  redactString(input: string): string {
    if (!input || typeof input !== 'string') {
      return input;
    }

    let redacted = input;

    // Redactar emails
    if (this.config.redactEmails) {
      redacted = this.redactEmails(redacted);
    }

    // Redactar teléfonos
    if (this.config.redactPhones) {
      redacted = this.redactPhones(redacted);
    }

    // Redactar tarjetas de crédito
    if (this.config.redactCreditCards) {
      redacted = this.redactCreditCards(redacted);
    }

    // Redactar IPs
    if (this.config.redactIps) {
      redacted = this.redactIps(redacted);
    }

    // Redactar nombres (con cuidado)
    if (this.config.redactNames) {
      redacted = this.redactNames(redacted);
    }

    // Redactar patrones personalizados
    if (this.config.customPatterns) {
      for (const customPattern of this.config.customPatterns) {
        redacted = redacted.replace(customPattern.pattern, customPattern.replacement);
      }
    }

    return redacted;
  }

  /**
   * Redactar PII de un objeto (recursivamente)
   */
  redactObject(obj: any): any {
    if (!obj) {
      return obj;
    }

    if (typeof obj === 'string') {
      return this.redactString(obj);
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.redactObject(item));
    }

    if (typeof obj === 'object') {
      const redacted: any = {};
      
      for (const [key, value] of Object.entries(obj)) {
        // Algunos campos pueden necesitar redacción completa
        if (this.shouldRedactField(key)) {
          redacted[key] = this.getRedactedValue(value);
        } else {
          redacted[key] = this.redactObject(value);
        }
      }
      
      return redacted;
    }

    return obj;
  }

  /**
   * Redactar emails con redacción parcial opcional
   */
  private redactEmails(input: string): string {
    if (this.config.partialRedaction) {
      return input.replace(this.patterns.email, (match) => {
        const [local, domain] = match.split('@');
        const redactedLocal = local.length > 2 
          ? local.substring(0, 2) + this.config.replacementChar.repeat(local.length - 2)
          : this.config.replacementChar.repeat(local.length);
        return `${redactedLocal}@${domain}`;
      });
    } else {
      return input.replace(this.patterns.email, '[EMAIL_REDACTED]');
    }
  }

  /**
   * Redactar teléfonos
   */
  private redactPhones(input: string): string {
    if (this.config.partialRedaction) {
      return input.replace(this.patterns.phone, (match) => {
        return match.substring(0, 3) + this.config.replacementChar.repeat(match.length - 3);
      });
    } else {
      return input.replace(this.patterns.phone, '[PHONE_REDACTED]');
    }
  }

  /**
   * Redactar tarjetas de crédito
   */
  private redactCreditCards(input: string): string {
    if (this.config.partialRedaction) {
      return input.replace(this.patterns.creditCard, (match) => {
        return this.config.replacementChar.repeat(match.length - 4) + match.slice(-4);
      });
    } else {
      return input.replace(this.patterns.creditCard, '[CARD_REDACTED]');
    }
  }

  /**
   * Redactar IPs
   */
  private redactIps(input: string): string {
    if (this.config.partialRedaction) {
      return input.replace(this.patterns.ip, (match) => {
        const parts = match.split('.');
        return `${parts[0]}.${parts[1]}.***.***.`;
      });
    } else {
      return input.replace(this.patterns.ip, '[IP_REDACTED]');
    }
  }

  /**
   * Redactar nombres (heurística conservadora)
   */
  private redactNames(input: string): string {
    // Lista de palabras comunes que NO son nombres
    const commonWords = new Set([
      'Chat', 'Service', 'Bot', 'User', 'Admin', 'System', 'API', 'HTTP', 'JSON',
      'Request', 'Response', 'Error', 'Success', 'Failed', 'Processing', 'Complete',
      'Start', 'End', 'Begin', 'Finish', 'Create', 'Update', 'Delete', 'Get',
      'Post', 'Put', 'Patch', 'Head', 'Options', 'True', 'False', 'Null', 'Undefined'
    ]);

    return input.replace(this.patterns.names, (match) => {
      // No redactar si es una palabra común
      const words = match.split(/\s+/);
      const isCommonWord = words.some(word => commonWords.has(word));
      
      if (isCommonWord) {
        return match;
      }

      if (this.config.partialRedaction) {
        return words.map(word => 
          word.length > 2 
            ? word.substring(0, 1) + this.config.replacementChar.repeat(word.length - 1)
            : this.config.replacementChar.repeat(word.length)
        ).join(' ');
      } else {
        return '[NAME_REDACTED]';
      }
    });
  }

  /**
   * Determinar si un campo debe ser redactado completamente
   */
  private shouldRedactField(fieldName: string): boolean {
    const sensitiveFields = [
      'password', 'token', 'secret', 'key', 'apikey', 'auth',
      'ssn', 'sin', 'dni', 'passport', 'license',
      'account', 'routing', 'swift', 'iban'
    ];

    const lowerFieldName = fieldName.toLowerCase();
    return sensitiveFields.some(sensitive => lowerFieldName.includes(sensitive));
  }

  /**
   * Obtener valor redactado para campos sensibles
   */
  private getRedactedValue(value: any): string {
    if (typeof value === 'string') {
      return value.length > 4 
        ? this.config.replacementChar.repeat(value.length - 4) + value.slice(-4)
        : this.config.replacementChar.repeat(value.length);
    }
    return '[SENSITIVE_REDACTED]';
  }

  /**
   * Redactar IP parcialmente para logs
   */
  redactIpForLogging(ip: string): string {
    if (!ip) return ip;
    
    // IPv4
    if (ip.includes('.')) {
      const parts = ip.split('.');
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.***.***.`;
      }
    }
    
    // IPv6 (redactar segunda mitad)
    if (ip.includes(':')) {
      const parts = ip.split(':');
      const halfLength = Math.floor(parts.length / 2);
      const redactedParts = [
        ...parts.slice(0, halfLength),
        ...Array(parts.length - halfLength).fill('****')
      ];
      return redactedParts.join(':');
    }
    
    return '[IP_REDACTED]';
  }

  /**
   * Obtener configuración actual de redacción
   */
  getConfig(): PiiRedactionConfig {
    return { ...this.config };
  }

  /**
   * Actualizar configuración de redacción
   */
  updateConfig(newConfig: Partial<PiiRedactionConfig>): void {
    Object.assign(this.config, newConfig);
  }
}