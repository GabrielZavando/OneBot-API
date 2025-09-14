import { 
  Controller, Post, Get, Delete, Param, Body, Res, UploadedFile, 
  UseInterceptors, BadRequestException, ParseUUIDPipe, Query 
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { FilesService } from './files.service';
import { UploadDocumentDto, FileResponseDto } from './dto/file.dto';
import { FileType } from './types/file.types';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@ApiTags('files')
@ApiBearerAuth()
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('avatars')
  @ApiOperation({ summary: 'Subir avatar para chatbot' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        return cb(new BadRequestException('Solo se permiten archivos de imagen'), false);
      }
      cb(null, true);
    },
  }))
  @Auth({ roles: [ROLES.Admin] })
  async uploadAvatar(@UploadedFile() file: Express.Multer.File): Promise<FileResponseDto> {
    if (!file) {
      throw new BadRequestException('No se proporcionó ningún archivo');
    }
    return this.filesService.uploadAvatar(file);
  }

  @Post('documents/:chatbotId')
  @ApiOperation({ summary: 'Subir documento para procesamiento RAG' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        title: {
          type: 'string',
          example: 'Manual de usuario',
        },
        description: {
          type: 'string',
          example: 'Documentación técnica del producto',
        },
        processForRAG: {
          type: 'boolean',
          example: true,
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          example: ['manual', 'tecnico'],
        },
      },
      required: ['file', 'title', 'processForRAG'],
    },
  })
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
    },
    fileFilter: (req, file, cb) => {
      const allowedMimes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/plain',
        'text/markdown',
      ];
      if (!allowedMimes.includes(file.mimetype)) {
        return cb(new BadRequestException('Tipo de archivo no soportado'), false);
      }
      cb(null, true);
    },
  }))
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async uploadDocument(
    @Param('chatbotId', ParseUUIDPipe) chatbotId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() metadata: UploadDocumentDto,
  ): Promise<FileResponseDto> {
    if (!file) {
      throw new BadRequestException('No se proporcionó ningún archivo');
    }
    return this.filesService.uploadDocument(chatbotId, file, metadata);
  }

  @Post('documents/:documentId/process')
  @ApiOperation({ summary: 'Procesar documento para RAG manualmente' })
  @ApiParam({ name: 'documentId', description: 'ID del documento' })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async processDocument(@Param('documentId') documentId: string) {
    return this.filesService.processDocumentForRAG(documentId);
  }

  @Get(':fileId')
  @ApiOperation({ summary: 'Descargar archivo' })
  @ApiParam({ name: 'fileId', description: 'ID del archivo' })
  async downloadFile(@Param('fileId') fileId: string, @Res() res: Response) {
    return this.filesService.streamFile(fileId, res);
  }

  @Get(':fileId/metadata')
  @ApiOperation({ summary: 'Obtener metadata de un archivo' })
  @ApiParam({ name: 'fileId', description: 'ID del archivo' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getFileMetadata(@Param('fileId') fileId: string) {
    return this.filesService.getFileMetadata(fileId);
  }

  @Get('chatbots/:chatbotId')
  @ApiOperation({ summary: 'Listar archivos de un chatbot' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
  @ApiQuery({ name: 'type', enum: FileType, required: false, description: 'Filtrar por tipo de archivo' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async listFilesByChatbot(
    @Param('chatbotId', ParseUUIDPipe) chatbotId: string,
    @Query('type') type?: FileType,
  ) {
    return this.filesService.listFilesByChatbot(chatbotId, type);
  }

  @Delete(':fileId')
  @ApiOperation({ summary: 'Eliminar archivo' })
  @ApiParam({ name: 'fileId', description: 'ID del archivo' })
  @Auth({ roles: [ROLES.Admin] })
  async deleteFile(@Param('fileId') fileId: string) {
    await this.filesService.deleteFile(fileId);
    return { message: 'Archivo eliminado correctamente' };
  }
}
