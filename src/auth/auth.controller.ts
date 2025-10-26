import { Body, Controller, Post, Req, Patch, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Auth } from './decorators/auth.decorator';
import { ROLES } from '../core/constants';
import { UpdateProfileDto } from './dto/update-profile.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Verifica un token de Firebase y retorna información del usuario.
   * Sincroniza el usuario en Firestore en su primera autenticación.
   * 
   * @param body - Objeto con el token de Firebase
   * @returns Información del usuario verificado y sincronizado
   */
  @Post('verify')
  @ApiOperation({ summary: 'Verificar token de Firebase y sincronizar usuario' })
  @ApiResponse({ status: 200, description: 'Token válido y usuario sincronizado' })
  @ApiResponse({ status: 400, description: 'Token faltante o inválido' })
  async verifyToken(@Body() body: { token: string; displayName?: string }) {
    if (!body.token) {
      throw new BadRequestException('Token requerido');
    }
    return this.authService.verifyAndSyncUser(body.token, body.displayName);
  }

  /**
   * Actualiza el perfil del usuario autenticado.
   * Permite modificar displayName, email y foto de perfil.
   * 
   * @param req - Request con información del usuario autenticado
   * @param updateProfileDto - Datos a actualizar
   * @param photo - Archivo de foto de perfil (opcional)
   * @returns Perfil actualizado del usuario
   */
  @Patch('profile')
  @Auth({ roles: [ROLES.User] })
  @UseInterceptors(FileInterceptor('photo'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar perfil del usuario autenticado' })
  @ApiResponse({ status: 200, description: 'Perfil actualizado correctamente' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 403, description: 'Sin permisos' })
  async updateProfile(
    @Req() req: any,
    @Body() updateProfileDto: UpdateProfileDto,
    @UploadedFile() photo?: Express.Multer.File,
  ) {
    return this.authService.updateUserProfile(req.user.uid, updateProfileDto, photo);
  }
}
