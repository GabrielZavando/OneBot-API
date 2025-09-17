import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../core/utils/logger.service';
import { RagPolicy, RAG_POLICIES } from '../../core/constants';
import { RagPolicyConfig } from '../interfaces/rag.interface';

/**
 * RAG Policy Service - Decide cuándo usar RAG
 * 
 * Responsabilidades:
 * - Determinar si una consulta requiere RAG
 * - Detectar small talk
 * - Aplicar políticas configurables
 * - Filtros de longitud mínima
 */
@Injectable()
export class RagPolicyService {
  
  constructor(private readonly loggerService: LoggerService) {}

  /**
   * Decidir si usar RAG para una consulta
   */
  shouldUseRag(query: string, policy: RagPolicyConfig, forceRag?: boolean): {
    useRag: boolean;
    reason: string;
  } {
    // Forzar RAG si se especifica
    if (forceRag === true) {
      return { useRag: true, reason: 'forced_by_request' };
    }

    if (forceRag === false) {
      return { useRag: false, reason: 'disabled_by_request' };
    }

    // Verificar política base
    switch (policy.policy) {
      case RAG_POLICIES.NEVER:
        return { useRag: false, reason: 'policy_never' };
      
      case RAG_POLICIES.ALWAYS:
        return { useRag: true, reason: 'policy_always' };
      
      case RAG_POLICIES.AUTO:
        return this.autoDecision(query, policy);
      
      default:
        return { useRag: false, reason: 'unknown_policy' };
    }
  }

  /**
   * Decisión automática basada en heurísticas
   */
  private autoDecision(query: string, policy: RagPolicyConfig): {
    useRag: boolean;
    reason: string;
  } {
    const trimmedQuery = query.trim();

    // Verificar longitud mínima
    const minLength = policy.minQueryLength || 3;
    if (trimmedQuery.length < minLength) {
      return { useRag: false, reason: 'query_too_short' };
    }

    // Detectar small talk si está habilitado
    if (policy.smallTalkDetection && this.isSmallTalk(trimmedQuery)) {
      return { useRag: false, reason: 'detected_small_talk' };
    }

    // Detectar consultas que requieren conocimiento específico
    if (this.requiresSpecificKnowledge(trimmedQuery)) {
      return { useRag: true, reason: 'requires_specific_knowledge' };
    }

    // Detectar preguntas directas
    if (this.isDirectQuestion(trimmedQuery)) {
      return { useRag: true, reason: 'direct_question' };
    }

    // Por defecto, usar RAG para consultas sustantivas
    if (trimmedQuery.length > 20) {
      return { useRag: true, reason: 'substantive_query' };
    }

    return { useRag: false, reason: 'default_no_rag' };
  }

  /**
   * Detectar small talk básico
   */
  private isSmallTalk(query: string): boolean {
    const smallTalkPatterns = [
      /^(hola|hi|hello|hey)$/i,
      /^(cómo estás|how are you|qué tal)$/i,
      /^(gracias|thanks|thank you)$/i,
      /^(adiós|bye|goodbye|hasta luego)$/i,
      /^(buenos días|buenas tardes|buenas noches|good morning|good afternoon|good evening)$/i,
    ];

    return smallTalkPatterns.some(pattern => pattern.test(query.trim()));
  }

  /**
   * Detectar si requiere conocimiento específico
   */
  private requiresSpecificKnowledge(query: string): boolean {
    const knowledgeKeywords = [
      'qué es', 'what is', 'define', 'explica', 'explain',
      'cómo funciona', 'how does', 'how to', 'cómo hacer',
      'diferencia entre', 'difference between',
      'ventajas', 'desventajas', 'advantages', 'disadvantages',
      'características', 'features', 'especificaciones',
      'precio', 'cost', 'costo', 'price',
    ];

    const lowerQuery = query.toLowerCase();
    return knowledgeKeywords.some(keyword => lowerQuery.includes(keyword));
  }

  /**
   * Detectar preguntas directas
   */
  private isDirectQuestion(query: string): boolean {
    const questionWords = [
      '¿', '?', 'qué', 'cómo', 'cuándo', 'dónde', 'quién', 'por qué',
      'what', 'how', 'when', 'where', 'who', 'why', 'which',
    ];

    const lowerQuery = query.toLowerCase();
    return questionWords.some(word => lowerQuery.includes(word));
  }

  /**
   * Obtener configuración de política por defecto
   */
  getDefaultPolicyConfig(): RagPolicyConfig {
    return {
      policy: RAG_POLICIES.AUTO,
      minQueryLength: 3,
      smallTalkDetection: true,
      fallbackToLlm: true,
    };
  }
}