import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../core/utils/logger.service';
import { DEFAULT_LIMITS } from '../../core/constants';
import {
  RetrievedDocument,
  RagContext,
} from '../interfaces/rag.interface';

/**
 * Context Builder Service - Construye contexto para el LLM
 * 
 * Responsabilidades:
 * - Combinar documentos recuperados en contexto coherente
 * - Aplicar límites de tokens
 * - Formatear para diferentes tipos de LLM
 * - Extraer fuentes y metadata
 */
@Injectable()
export class ContextBuilderService {
  
  constructor(private readonly loggerService: LoggerService) {}

  /**
   * Construir contexto para LLM desde documentos recuperados
   */
  buildContext(
    query: string,
    documents: RetrievedDocument[],
    maxContextLength: number = DEFAULT_LIMITS.MAX_CONTEXT_LENGTH,
  ): RagContext {
    try {
      // Ordenar documentos por relevancia
      const sortedDocs = documents.sort((a, b) => b.score - a.score);

      // Construir texto de contexto
      const contextText = this.buildContextText(sortedDocs, maxContextLength);

      // Extraer fuentes únicas
      const sources = this.extractSources(sortedDocs);

      const context: RagContext = {
        query,
        documents: sortedDocs,
        contextText,
        sources,
        retrievalMetadata: {
          totalDocuments: documents.length,
          strategy: 'similarity', // TODO: obtener del retrieval result
          executionTime: 0, // TODO: pasar desde retrieval
        },
      };

      this.loggerService.log('Context built', 'ContextBuilderService', {
        query: query.substring(0, 100),
        documentsUsed: sortedDocs.length,
        contextLength: contextText.length,
        sourcesCount: sources.length,
      });

      return context;
    } catch (error) {
      this.loggerService.error('Failed to build context', error.stack, 'ContextBuilderService');
      throw error;
    }
  }

  /**
   * Construir texto de contexto respetando límites de longitud
   */
  private buildContextText(
    documents: RetrievedDocument[],
    maxLength: number,
  ): string {
    if (documents.length === 0) {
      return '';
    }

    const sections: string[] = [];
    let currentLength = 0;

    // Header
    const header = 'Información relevante:\n\n';
    sections.push(header);
    currentLength += header.length;

    // Agregar documentos hasta alcanzar el límite
    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      const section = this.formatDocumentSection(doc, i + 1);
      
      // Verificar si agregar esta sección excede el límite
      if (currentLength + section.length > maxLength) {
        // Si es el primer documento y aún excede, truncar
        if (i === 0) {
          const availableSpace = maxLength - currentLength - 50; // Reservar espacio para "..."
          if (availableSpace > 100) {
            const truncatedContent = doc.content.substring(0, availableSpace);
            const truncatedSection = `${i + 1}. ${truncatedContent}...\nFuente: ${doc.source || 'Desconocida'}\n\n`;
            sections.push(truncatedSection);
          }
        }
        break;
      }

      sections.push(section);
      currentLength += section.length;
    }

    return sections.join('');
  }

  /**
   * Formatear una sección de documento
   */
  private formatDocumentSection(doc: RetrievedDocument, index: number): string {
    const source = doc.source || doc.metadata?.source || 'Fuente desconocida';
    const relevanceScore = Math.round(doc.score * 100);
    
    return `${index}. ${doc.content}\nFuente: ${source} (Relevancia: ${relevanceScore}%)\n\n`;
  }

  /**
   * Extraer fuentes únicas de los documentos
   */
  private extractSources(documents: RetrievedDocument[]): string[] {
    const sourcesSet = new Set<string>();
    
    documents.forEach(doc => {
      const source = doc.source || doc.metadata?.source || 'Fuente desconocida';
      sourcesSet.add(source);
    });

    return Array.from(sourcesSet);
  }

  /**
   * Formatear contexto para prompt de sistema
   */
  formatSystemPrompt(context: RagContext): string {
    if (!context.contextText.trim()) {
      return 'Responde basándote en tu conocimiento general.';
    }

    return `Eres un asistente especializado. Responde la pregunta del usuario basándote ÚNICAMENTE en la información proporcionada a continuación. Si la información no es suficiente para responder la pregunta, indícalo claramente.

${context.contextText}

Instrucciones:
- Responde de manera clara y concisa
- Cita las fuentes cuando sea relevante
- Si la información no está en el contexto, no inventes respuestas
- Mantén un tono profesional y útil`;
  }

  /**
   * Formatear contexto para incluir en el prompt del usuario
   */
  formatUserPrompt(query: string, context: RagContext): string {
    if (!context.contextText.trim()) {
      return query;
    }

    return `Contexto:
${context.contextText}

Pregunta: ${query}`;
  }

  /**
   * Calcular estadísticas del contexto
   */
  getContextStats(context: RagContext): {
    documentsCount: number;
    contextLength: number;
    sourcesCount: number;
    averageRelevance: number;
  } {
    const averageRelevance = context.documents.length > 0
      ? context.documents.reduce((sum, doc) => sum + doc.score, 0) / context.documents.length
      : 0;

    return {
      documentsCount: context.documents.length,
      contextLength: context.contextText.length,
      sourcesCount: context.sources.length,
      averageRelevance: Math.round(averageRelevance * 100) / 100,
    };
  }
}