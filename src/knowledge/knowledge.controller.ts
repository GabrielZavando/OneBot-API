import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { KnowledgeService } from './knowledge.service';
import { QueryRagDto, IngestDocumentDto } from './dto/rag.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../core/constants';

/**
 * Knowledge Controller - API para gestión de conocimiento y RAG
 */
@ApiTags('knowledge')
@ApiBearerAuth()
@Controller('knowledge')
@UseGuards(AuthGuard)
export class KnowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  /**
   * Procesar consulta RAG
   */
  @Post('query')
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ summary: 'Procesar consulta RAG' })
  async queryRag(@Body() queryRagDto: QueryRagDto, @Request() req: any) {
    const ragRequest = {
      query: queryRagDto.query,
      botId: queryRagDto.botId,
      userId: queryRagDto.userId || req.user?.uid,
      sessionId: queryRagDto.sessionId,
      retrievalConfig: {
        strategy: 'similarity' as const,
        topK: queryRagDto.topK || 5,
        scoreThreshold: queryRagDto.scoreThreshold || 0.7,
        filters: queryRagDto.filters,
      },
      ragPolicy: queryRagDto.forceRag !== undefined ? {
        policy: queryRagDto.forceRag ? 'always' as const : 'never' as const,
      } : undefined,
    };

    return this.knowledgeService.processRagQuery(ragRequest);
  }

  /**
   * Buscar documentos (sin generación)
   */
  @Post('search')
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ summary: 'Buscar documentos relacionados (sin generación)' })
  async searchDocuments(@Body() queryRagDto: QueryRagDto) {
    return this.knowledgeService.searchDocuments(
      queryRagDto.query,
      queryRagDto.botId,
      {
        strategy: 'similarity',
        topK: queryRagDto.topK || 5,
        scoreThreshold: queryRagDto.scoreThreshold || 0.7,
        filters: queryRagDto.filters,
      }
    );
  }

  /**
   * Ingestar documento
   */
  @Post('ingest')
  @Auth({ roles: [ROLES.Editor] })
  @ApiOperation({ summary: 'Ingestar documento en el vectorstore' })
  async ingestDocument(@Body() ingestDto: IngestDocumentDto) {
    return this.knowledgeService.ingestDocument(
      ingestDto.content,
      ingestDto.botId,
      {
        ...ingestDto.metadata,
        source: ingestDto.source,
        chunkSize: ingestDto.chunkSize,
        chunkOverlap: ingestDto.chunkOverlap,
      }
    );
  }
}
