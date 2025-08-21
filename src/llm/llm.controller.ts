import { Body, Controller, Post } from '@nestjs/common';
import { LlmService } from './llm.service';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@Controller('llm')
export class LlmController {
  constructor(private readonly llm: LlmService) {}

  @Post('generate')
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async generate(@Body() body: { prompt: string; options?: Record<string, any> }) {
    return this.llm.generate(body.prompt, body.options);
  }
}
