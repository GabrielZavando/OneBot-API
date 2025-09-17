import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { BotsService } from './bots.service';
import { CreateBotDto } from './dto/create-bot.dto';
import { UpdateBotDto } from './dto/update-bot.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../core/constants';

/**
 * Bots Controller - Gestión de bots
 */
@Controller('bots')
@UseGuards(AuthGuard)
export class BotsController {
  constructor(private readonly botsService: BotsService) {}

  /**
   * Crear un nuevo bot
   */
  @Post()
  @Auth({ roles: [ROLES.User] })
  @Post()
  create(@Body() createBotDto: CreateBotDto, @Request() req: any) {
    return this.botsService.create(createBotDto, req.user);
  }

  /**
   * Obtener todos los bots del usuario
   */
  @Get()
  @Auth({ roles: [ROLES.User] })
  findAll(@Request() req: any) {
    return this.botsService.findByOwner(req.user.uid);
  }

  /**
   * Obtener un bot específico
   */
    @Get(':id')
  @Auth({ roles: [ROLES.User] })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.botsService.findOne(id, req.user.uid);
  }

  /**
   * Obtener configuración de orquestación de un bot
   */
  @Get(':id/orchestration')
  @Auth({ ownership: 'id' })
  getOrchestration(@Param('id') id: string, @Request() req: any) {
    return this.botsService.getOrchestrationConfig(id, req.user.uid);
  }

  /**
   * Actualizar un bot
   */
  @Patch(':id')
  @Auth({ ownership: 'id' })
  update(
    @Param('id') id: string,
    @Body() updateBotDto: UpdateBotDto,
    @Request() req: any,
  ) {
    return this.botsService.update(id, updateBotDto, req.user.uid);
  }

  /**
   * Eliminar un bot
   */
  @Delete(':id')
  @Auth({ ownership: 'id' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.botsService.remove(id, req.user.uid);
  }
}