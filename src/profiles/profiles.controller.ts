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
  Query,
} from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import { CreateLlmProfileDto } from './dto/create-llm-profile.dto';
import { CreateVectorstoreProfileDto } from './dto/create-vectorstore-profile.dto';
import { CreateUiProfileDto } from './dto/create-ui-profile.dto';
import { UpdateLlmProfileDto } from './dto/update-profile.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../core/constants';

/**
 * Profiles Controller - Gestión de perfiles
 */
@Controller('profiles')
@UseGuards(AuthGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  /**
   * Crear un perfil LLM
   */
  @Post('llm')
  @Auth({ roles: [ROLES.User] })
  createLlmProfile(@Body() createLlmProfileDto: CreateLlmProfileDto, @Request() req: any) {
    return this.profilesService.createLlmProfile(createLlmProfileDto, req.user.uid);
  }

  /**
   * Crear un perfil de Vectorstore
   */
  @Post('vectorstore')
  @Auth({ roles: [ROLES.User] })
  createVectorstoreProfile(@Body() createVectorstoreProfileDto: CreateVectorstoreProfileDto, @Request() req: any) {
    return this.profilesService.createVectorstoreProfile(createVectorstoreProfileDto, req.user.uid);
  }

  /**
   * Crear un perfil de UI
   */
  @Post('ui')
  @Auth({ roles: [ROLES.User] })
  createUiProfile(@Body() createUiProfileDto: CreateUiProfileDto, @Request() req: any) {
    return this.profilesService.createUiProfile(createUiProfileDto, req.user.uid);
  }

  /**
   * Obtener perfiles del usuario por tipo
   */
  @Get()
  @Auth({ roles: [ROLES.User] })
  findAll(@Request() req: any, @Query('type') type?: 'llm' | 'vectorstore' | 'ui') {
    return this.profilesService.findByOwnerAndType(req.user.uid, type);
  }

  /**
   * Obtener un perfil específico
   */
  @Get(':id')
  @Auth({ ownership: 'id' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.profilesService.findOne(id, req.user.uid);
  }

  /**
   * Actualizar un perfil LLM
   */
  @Patch('llm/:id')
  @Auth({ ownership: 'id' })
  updateLlmProfile(
    @Param('id') id: string,
    @Body() updateLlmProfileDto: UpdateLlmProfileDto,
    @Request() req: any,
  ) {
    return this.profilesService.updateLlmProfile(id, updateLlmProfileDto, req.user.uid);
  }

  /**
   * Eliminar un perfil
   */
  @Delete(':id')
  @Auth({ ownership: 'id' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.profilesService.remove(id, req.user.uid);
  }
}