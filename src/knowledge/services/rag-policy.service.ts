import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../core/utils/logger.service';
import { RAG_POLICIES, RAG_GATE_DEFAULTS } from '../../core/constants';
import { RagPolicyConfig, RagGateConfig, RetrievedDocument } from '../interfaces/rag.interface';

/**
 * RAG Policy Service - Decide cuándo usar RAG con gates avanzados
 * 
 * Responsabilidades:
 * - Determinar si una consulta requiere RAG
 * - Aplicar gates de control: minChars, small-talk, minScore, thresholdCount
 * - Evaluar relevancia de documentos recuperados
 * - Aplicar políticas configurables (always, auto, never)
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
    gateResults?: Record<string, boolean>;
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
        // Verificar gates mínimos incluso en modo ALWAYS
        const alwaysGates = this.evaluateGates(query, policy.gates || {});
        if (!alwaysGates.minChars || !alwaysGates.smallTalk) {
          return { 
            useRag: false, 
            reason: 'policy_always_but_gates_failed',
            gateResults: alwaysGates
          };
        }
        return { useRag: true, reason: 'policy_always', gateResults: alwaysGates };
      
      case RAG_POLICIES.AUTO:
        return this.autoDecisionWithGates(query, policy);
      
      default:
        return { useRag: false, reason: 'unknown_policy' };
    }
  }

  /**
   * Evaluar si documentos recuperados cumplen con gates de relevancia
   */
  shouldUseRetrievedDocuments(
    documents: RetrievedDocument[],
    gateConfig: RagGateConfig = {}
  ): {
    useDocuments: boolean;
    reason: string;
    relevantCount: number;
    totalCount: number;
  } {
    const minScore = gateConfig.minScore ?? RAG_GATE_DEFAULTS.MIN_SCORE;
    const thresholdCount = gateConfig.thresholdCount ?? RAG_GATE_DEFAULTS.THRESHOLD_COUNT;

    // Filtrar documentos que superen el score mínimo
    const relevantDocs = documents.filter(doc => doc.score >= minScore);
    
    const result = {
      relevantCount: relevantDocs.length,
      totalCount: documents.length,
      useDocuments: relevantDocs.length >= thresholdCount,
      reason: ''
    };

    if (result.useDocuments) {
      result.reason = `${relevantDocs.length}_docs_above_threshold`;
    } else if (relevantDocs.length === 0) {
      result.reason = 'no_docs_above_min_score';
    } else {
      result.reason = `only_${relevantDocs.length}_docs_above_threshold_need_${thresholdCount}`;
    }

    this.loggerService.log(
      `RAG document evaluation: ${result.reason}`,
      'RagPolicyService',
      {
        relevantCount: result.relevantCount,
        totalCount: result.totalCount,
        minScore,
        thresholdCount,
        useDocuments: result.useDocuments
      }
    );

    return result;
  }

  /**
   * Evaluar gates de control individualmente
   */
  private evaluateGates(query: string, gateConfig: RagGateConfig): Record<string, boolean> {
    const gates = {
      minChars: this.checkMinChars(query, gateConfig),
      smallTalk: this.checkSmallTalk(query, gateConfig),
    };

    this.loggerService.debug(
      'RAG gates evaluation',
      'RagPolicyService',
      { query: query.substring(0, 50), gates }
    );

    return gates;
  }

  /**
   * Decisión automática basada en gates y heurísticas
   */
  private autoDecisionWithGates(query: string, policy: RagPolicyConfig): {
    useRag: boolean;
    reason: string;
    gateResults: Record<string, boolean>;
  } {
    const gateConfig = policy.gates || {};
    const gates = this.evaluateGates(query, gateConfig);

    // Si algún gate falla, no usar RAG
    if (!gates.minChars) {
      return { useRag: false, reason: 'gate_min_chars_failed', gateResults: gates };
    }

    if (!gates.smallTalk) {
      return { useRag: false, reason: 'gate_small_talk_detected', gateResults: gates };
    }

    // Aplicar heurísticas adicionales para modo AUTO
    const heuristicResult = this.applyAutoHeuristics(query);
    
    return {
      useRag: heuristicResult.useRag,
      reason: heuristicResult.reason,
      gateResults: gates
    };
  }

  /**
   * Verificar gate de caracteres mínimos
   */
  private checkMinChars(query: string, gateConfig: RagGateConfig): boolean {
    const minChars = gateConfig.minChars ?? RAG_GATE_DEFAULTS.MIN_CHARS;
    return query.trim().length >= minChars;
  }

  /**
   * Verificar gate de small talk
   */
  private checkSmallTalk(query: string, gateConfig: RagGateConfig): boolean {
    const smallTalkEnabled = gateConfig.smallTalkDetection ?? RAG_GATE_DEFAULTS.SMALL_TALK_ENABLED;
    
    if (!smallTalkEnabled) {
      return true; // Si no está habilitada la detección, el gate pasa
    }

    return !this.isSmallTalk(query);
  }

  /**
   * Aplicar heurísticas para modo AUTO
   */
  private applyAutoHeuristics(query: string): { useRag: boolean; reason: string } {
    const trimmedQuery = query.trim();

    // Detectar consultas que requieren conocimiento específico
    if (this.requiresSpecificKnowledge(trimmedQuery)) {
      return { useRag: true, reason: 'requires_specific_knowledge' };
    }

    // Detectar preguntas directas
    if (this.isDirectQuestion(trimmedQuery)) {
      return { useRag: true, reason: 'direct_question' };
    }

    // Consultas sustantivas (más de 20 caracteres)
    if (trimmedQuery.length > 20) {
      return { useRag: true, reason: 'substantive_query' };
    }

    return { useRag: false, reason: 'default_no_rag' };
  }

  /**
   * Decisión automática basada en heurísticas (método legacy)
   * @deprecated Usar autoDecisionWithGates en su lugar
   */
  private autoDecision(query: string, policy: RagPolicyConfig): {
    useRag: boolean;
    reason: string;
  } {
    const trimmedQuery = query.trim();

    // Verificar longitud mínima (backward compatibility)
    const minLength = policy.minQueryLength || policy.gates?.minChars || RAG_GATE_DEFAULTS.MIN_CHARS;
    if (trimmedQuery.length < minLength) {
      return { useRag: false, reason: 'query_too_short' };
    }

    // Detectar small talk si está habilitado (backward compatibility)
    const smallTalkEnabled = policy.smallTalkDetection ?? policy.gates?.smallTalkDetection ?? true;
    if (smallTalkEnabled && this.isSmallTalk(trimmedQuery)) {
      return { useRag: false, reason: 'detected_small_talk' };
    }

    return this.applyAutoHeuristics(trimmedQuery);
  }

  /**
   * Detectar small talk básico
   */
  private isSmallTalk(query: string): boolean {
    const smallTalkPatterns = [
      /^(hola|hi|hello|hey|buenos días|buenas tardes|buenas noches)$/i,
      /^(cómo estás|how are you|qué tal|what's up)$/i,
      /^(gracias|thanks|thank you|muchas gracias)$/i,
      /^(adiós|bye|goodbye|hasta luego|nos vemos)$/i,
      /^(good morning|good afternoon|good evening|good night)$/i,
      /^(sí|no|yes|no|ok|okay|vale)$/i,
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
      'diferencia entre', 'difference between', 'comparar',
      'ventajas', 'desventajas', 'advantages', 'disadvantages',
      'características', 'features', 'especificaciones', 'specs',
      'precio', 'cost', 'costo', 'price', 'cuánto cuesta',
      'información sobre', 'details about', 'tell me about',
    ];

    const lowerQuery = query.toLowerCase();
    return knowledgeKeywords.some(keyword => lowerQuery.includes(keyword));
  }

  /**
   * Detectar preguntas directas
   */
  private isDirectQuestion(query: string): boolean {
    const questionWords = [
      '¿', '?', 'qué', 'cómo', 'cuándo', 'dónde', 'quién', 'por qué', 'cuál',
      'what', 'how', 'when', 'where', 'who', 'why', 'which', 'can you',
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
      gates: {
        minChars: RAG_GATE_DEFAULTS.MIN_CHARS,
        smallTalkDetection: RAG_GATE_DEFAULTS.SMALL_TALK_ENABLED,
        minScore: RAG_GATE_DEFAULTS.MIN_SCORE,
        thresholdCount: RAG_GATE_DEFAULTS.THRESHOLD_COUNT,
      },
      fallbackToLlm: true,
    };
  }

  /**
   * Crear configuración de gates con valores por defecto
   */
  normalizeGateConfig(gateConfig?: Partial<RagGateConfig>): RagGateConfig {
    return {
      minChars: gateConfig?.minChars ?? RAG_GATE_DEFAULTS.MIN_CHARS,
      smallTalkDetection: gateConfig?.smallTalkDetection ?? RAG_GATE_DEFAULTS.SMALL_TALK_ENABLED,
      minScore: gateConfig?.minScore ?? RAG_GATE_DEFAULTS.MIN_SCORE,
      thresholdCount: gateConfig?.thresholdCount ?? RAG_GATE_DEFAULTS.THRESHOLD_COUNT,
    };
  }
}