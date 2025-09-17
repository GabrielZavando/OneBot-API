import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../core/utils/logger.service';
import { RETRIEVAL_STRATEGIES } from '../../core/constants';
import {
  RetrievalConfig,
  RetrievedDocument,
  RetrievalResult,
} from '../interfaces/rag.interface';

/**
 * Retrieval Service - Recuperación de documentos desde vectorstore
 * 
 * Responsabilidades:
 * - Búsqueda por similitud semántica
 * - Implementar estrategias MMR y hybrid
 * - Aplicar filtros y scoring
 * - Integración con Qdrant
 */
@Injectable()
export class RetrievalService {
  
  constructor(private readonly loggerService: LoggerService) {}

  /**
   * Recuperar documentos relevantes
   */
  async retrieveDocuments(
    query: string,
    botId: string,
    config: RetrievalConfig,
  ): Promise<RetrievalResult> {
    const startTime = Date.now();

    try {
      let documents: RetrievedDocument[] = [];

      switch (config.strategy) {
        case RETRIEVAL_STRATEGIES.SIMILARITY:
          documents = await this.similaritySearch(query, botId, config);
          break;
        
        case RETRIEVAL_STRATEGIES.MMR:
          documents = await this.mmrSearch(query, botId, config);
          break;
        
        case RETRIEVAL_STRATEGIES.HYBRID:
          documents = await this.hybridSearch(query, botId, config);
          break;
        
        default:
          throw new Error(`Unknown retrieval strategy: ${config.strategy}`);
      }

      // Filtrar por score threshold
      documents = documents.filter(doc => doc.score >= config.scoreThreshold);

      // Limitar resultados
      documents = documents.slice(0, config.topK);

      const executionTime = Date.now() - startTime;

      this.loggerService.log('Documents retrieved', 'RetrievalService', {
        query: query.substring(0, 100),
        botId,
        strategy: config.strategy,
        totalDocuments: documents.length,
        executionTime,
      });

      return {
        documents,
        query,
        strategy: config.strategy,
        totalDocuments: documents.length,
        executionTime,
      };
    } catch (error) {
      this.loggerService.error('Retrieval failed', error.stack, 'RetrievalService', {
        query: query.substring(0, 100),
        botId,
        strategy: config.strategy,
      });
      throw error;
    }
  }

  /**
   * Búsqueda por similitud semántica
   */
  private async similaritySearch(
    query: string,
    botId: string,
    config: RetrievalConfig,
  ): Promise<RetrievedDocument[]> {
    // TODO: Implementar integración con Qdrant
    // Por ahora, retornar mock data para estructura
    return this.getMockDocuments(query, config.topK);
  }

  /**
   * Búsqueda con Maximal Marginal Relevance (MMR)
   */
  private async mmrSearch(
    query: string,
    botId: string,
    config: RetrievalConfig,
  ): Promise<RetrievedDocument[]> {
    // TODO: Implementar MMR real
    // MMR balances relevance and diversity
    const lambda = config.diversityLambda || 0.5;
    
    // Simular MMR con mock data
    const candidates = this.getMockDocuments(query, config.topK * 2);
    return this.applyMmrDiversification(candidates, config.topK, lambda);
  }

  /**
   * Búsqueda híbrida (semántica + keyword)
   */
  private async hybridSearch(
    query: string,
    botId: string,
    config: RetrievalConfig,
  ): Promise<RetrievedDocument[]> {
    // TODO: Combinar búsqueda semántica y por keywords
    return this.getMockDocuments(query, config.topK);
  }

  /**
   * Aplicar diversificación MMR
   */
  private applyMmrDiversification(
    candidates: RetrievedDocument[],
    topK: number,
    lambda: number,
  ): RetrievedDocument[] {
    if (candidates.length <= topK) return candidates;

    const selected: RetrievedDocument[] = [];
    const remaining = [...candidates];

    // Seleccionar el más relevante primero
    const first = remaining.shift()!;
    selected.push(first);

    // Seleccionar el resto balanceando relevancia y diversidad
    while (selected.length < topK && remaining.length > 0) {
      let bestIndex = 0;
      let bestScore = -Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const candidate = remaining[i];
        
        // Score de relevancia
        const relevanceScore = candidate.score;
        
        // Score de diversidad (simplificado)
        const maxSimilarity = Math.max(
          ...selected.map(doc => this.calculateSimilarity(candidate, doc))
        );
        
        // Score MMR combinado
        const mmrScore = lambda * relevanceScore - (1 - lambda) * maxSimilarity;
        
        if (mmrScore > bestScore) {
          bestScore = mmrScore;
          bestIndex = i;
        }
      }

      selected.push(remaining.splice(bestIndex, 1)[0]);
    }

    return selected;
  }

  /**
   * Calcular similitud simple entre documentos
   */
  private calculateSimilarity(doc1: RetrievedDocument, doc2: RetrievedDocument): number {
    // Implementación simplificada - en producción usar embeddings
    const words1 = new Set(doc1.content.toLowerCase().split(/\s+/));
    const words2 = new Set(doc2.content.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size; // Jaccard similarity
  }

  /**
   * Generar documentos mock para testing
   */
  private getMockDocuments(query: string, count: number): RetrievedDocument[] {
    const mockDocs: RetrievedDocument[] = [];
    
    for (let i = 0; i < count; i++) {
      mockDocs.push({
        id: `doc_${i}`,
        content: `Mock document ${i} related to: ${query}. This contains relevant information that would help answer the user's question.`,
        metadata: {
          source: `source_${i}`,
          type: 'documentation',
          lastUpdated: new Date().toISOString(),
        },
        score: Math.max(0.5, 1 - (i * 0.1)), // Decreasing relevance
        source: `Document ${i}`,
      });
    }

    return mockDocs;
  }

  /**
   * Obtener configuración de retrieval por defecto
   */
  getDefaultRetrievalConfig(): RetrievalConfig {
    return {
      strategy: RETRIEVAL_STRATEGIES.SIMILARITY,
      topK: 5,
      scoreThreshold: 0.7,
      diversityLambda: 0.5,
      filters: {},
    };
  }
}