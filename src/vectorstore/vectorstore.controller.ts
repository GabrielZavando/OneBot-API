import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { VectorstoreService } from './vectorstore.service';
import { UpsertEmbeddingsDto, QueryEmbeddingsDto, UpsertTextsDto } from './dto/vectorstore.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';
import { EmbeddingsService } from '../embeddings/embeddings.service';

@ApiTags('vectorstore')
@ApiBearerAuth()
@Controller('vectorstore')
export class VectorstoreController {
  constructor(
    private readonly vectorstore: VectorstoreService,
    private readonly embeddings: EmbeddingsService,
  ) {}

  @Post('embeddings')
  @ApiOperation({ summary: 'Upsert embeddings into the vectorstore' })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  upsert(@Body() dto: UpsertEmbeddingsDto) {
    return this.vectorstore.upsert(dto);
  }

  @Post('query')
  @ApiOperation({ summary: 'Query similar vectors' })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor, ROLES.User] })
  query(@Body() dto: QueryEmbeddingsDto) {
    return this.vectorstore.query(dto);
  }

  @Post('upsert-texts')
  @ApiOperation({ summary: 'Embed texts and upsert into the vectorstore' })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async upsertTexts(@Body() dto: UpsertTextsDto) {
    if (!this.embeddings.enabled()) {
      return { upserted: 0, disabled: true };
    }
    const texts = dto.items.map(i => i.text);
    const vectors = await this.embeddings.embed(texts);
    const items = dto.items.map((it, idx) => ({ id: it.id, vector: vectors[idx], payload: it.payload }));
    return this.vectorstore.upsert({ items } as any);
  }
}
