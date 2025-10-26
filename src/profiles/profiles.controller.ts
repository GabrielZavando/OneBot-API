import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ProfilesService } from './profiles.service';
import { CreateLlmProfileDto } from './dto/create-llm-profile.dto';
import { CreateVectorstoreProfileDto } from './dto/create-vectorstore-profile.dto';
import { CreateUiProfileDto } from './dto/create-ui-profile.dto';
import { UpdateLlmProfileDto, UpdateVectorstoreProfileDto, UpdateUiProfileDto } from './dto/update-profile.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { UserId } from '../auth/decorators/user.decorator';
import { ROLES } from '../core/constants';

/**
 * Profiles Controller - Gestión de perfiles
 */
@ApiTags('profiles')
@ApiBearerAuth()
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  /**
   * Crear un perfil LLM
   */
  @Post('llm')
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ summary: 'Crear perfil LLM' })
  @ApiResponse({ status: 201, description: 'Perfil LLM creado' })
  createLlmProfile(@Body() createLlmProfileDto: CreateLlmProfileDto, @UserId() userId: string) {
    return this.profilesService.createLlmProfile(createLlmProfileDto, userId);
  }

  /**
   * Crear un perfil de Vectorstore
   */
  @Post('vectorstore')
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ summary: 'Crear perfil de Vectorstore' })
  @ApiResponse({ status: 201, description: 'Perfil de Vectorstore creado' })
  createVectorstoreProfile(@Body() createVectorstoreProfileDto: CreateVectorstoreProfileDto, @UserId() userId: string) {
    return this.profilesService.createVectorstoreProfile(createVectorstoreProfileDto, userId);
  }

  /**
   * Crear un perfil de UI
   */
  @Post('ui')
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ summary: 'Crear perfil de UI' })
  @ApiResponse({ status: 201, description: 'Perfil de UI creado' })
  createUiProfile(@Body() createUiProfileDto: CreateUiProfileDto, @UserId() userId: string) {
    return this.profilesService.createUiProfile(createUiProfileDto, userId);
  }

  /**
   * Obtener perfiles del usuario por tipo con paginación
   */
  @Get()
  @Auth({ roles: [ROLES.User] })
  @ApiOperation({ summary: 'Listar perfiles del usuario, opcionalmente por tipo' })
  @ApiQuery({ name: 'type', required: false, enum: ['llm', 'vectorstore', 'ui'], description: 'Filtrar por tipo de perfil' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Número máximo de perfiles a retornar', example: 10 })
  @ApiQuery({ name: 'cursor', required: false, type: String, description: 'Cursor de paginación devuelto por la respuesta anterior' })
  findAll(
    @UserId() userId: string,
    @Query('type') type?: 'llm' | 'vectorstore' | 'ui',
    @Query('limit') limit: number = 10,
    @Query('cursor') cursor?: string,
  ) {
    return this.profilesService.findByOwnerAndType(userId, type, limit, cursor);
  }

  /**
   * Obtener un perfil específico
   */
  @Get(':id')
  @Auth({ ownership: { resourceType: 'profile', paramName: 'id' } })
  @ApiOperation({ summary: 'Obtener un perfil por ID' })
  findOne(@Param('id') id: string, @UserId() userId: string) {
    return this.profilesService.findOne(id, userId);
  }

  /**
   * Actualizar un perfil LLM
   */
  @Patch('llm/:id')
  @Auth({ ownership: { resourceType: 'profile', paramName: 'id' } })
  @ApiOperation({ summary: 'Actualizar un perfil LLM por ID' })
  updateLlmProfile(
    @Param('id') id: string,
    @Body() updateLlmProfileDto: UpdateLlmProfileDto,
    @UserId() userId: string,
  ) {
    return this.profilesService.updateLlmProfile(id, updateLlmProfileDto, userId);
  }

  /**
   * Actualizar un perfil Vectorstore
   */
  @Patch('vectorstore/:id')
  @Auth({ ownership: { resourceType: 'profile', paramName: 'id' } })
  @ApiOperation({ summary: 'Actualizar un perfil Vectorstore por ID' })
  updateVectorstoreProfile(
    @Param('id') id: string,
    @Body() updateVectorstoreProfileDto: UpdateVectorstoreProfileDto,
    @UserId() userId: string,
  ) {
    return this.profilesService.updateVectorstoreProfile(id, updateVectorstoreProfileDto, userId);
  }

  /**
   * Actualizar un perfil UI
   */
  @Patch('ui/:id')
  @Auth({ ownership: { resourceType: 'profile', paramName: 'id' } })
  @ApiOperation({ summary: 'Actualizar un perfil UI por ID' })
  updateUiProfile(
    @Param('id') id: string,
    @Body() updateUiProfileDto: UpdateUiProfileDto,
    @UserId() userId: string,
  ) {
    return this.profilesService.updateUiProfile(id, updateUiProfileDto, userId);
  }

  /**
   * Eliminar un perfil
   */
  @Delete(':id')
  @Auth({ ownership: { resourceType: 'profile', paramName: 'id' } })
  @ApiOperation({ summary: 'Eliminar un perfil por ID' })
  remove(@Param('id') id: string, @UserId() userId: string) {
    return this.profilesService.remove(id, userId);
  }
}