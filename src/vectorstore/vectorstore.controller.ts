import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { VectorstoreService } from './vectorstore.service';
import { UpsertEmbeddingsDto, QueryEmbeddingsDto } from './dto/vectorstore.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@ApiTags('vectorstore')
@ApiBearerAuth()
@Controller('vectorstore')
export class VectorstoreController {
  constructor(private readonly vectorstore: VectorstoreService) {}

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
}
