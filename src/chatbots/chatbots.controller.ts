import { Controller, Post, Body, Get, Param, Patch, Delete, Req, Logger, UploadedFile, UseInterceptors, NotFoundException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ChatbotsService } from './chatbots.service';
import { CreateChatbotDto } from './dto/create-chatbot.dto';
import { UpdateChatbotDto } from './dto/update-chatbot.dto';
import { ApiTags, ApiBearerAuth, ApiBody, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { VectorstoreService } from '../vectorstore/vectorstore.service';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { QueryEmbeddingsDto, UpsertTextsDto } from '../vectorstore/dto/vectorstore.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@ApiTags('chatbots')
@ApiBearerAuth()
@Controller('chatbots')
export class ChatbotsController {
  private readonly logger = new Logger(ChatbotsController.name);
  constructor(
    private readonly service: ChatbotsService,
    private readonly vectorstore: VectorstoreService,
    private readonly embeddings: EmbeddingsService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Crear chatbot',
    description:
      'Crea un chatbot y asigna un avatar por defecto automáticamente. ' +
      'El avatar por defecto es una imagen preconfigurada del sistema. ' +
      'Para cambiar el avatar debes usar el endpoint POST /chatbots/{id}/avatar (multipart/form-data).'
  })
  @ApiBearerAuth()
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  @ApiBody({
    description:
      'Crea un chatbot. El avatar se asigna por defecto y la UI se inicializa con valores por defecto. ' +
      'Puedes actualizar la UI vía PATCH /chatbots/{id} y el avatar vía POST /chatbots/{id}/avatar.',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Asistente OpenAI' },
        description: { type: 'string', example: 'Asistente basado en GPT-4o-mini' },
        systemPrompt: { type: 'string', example: 'You are a helpful assistant.' },
  llmProvider: { type: 'string', enum: ['openai', 'gemini', 'anthropic'], example: 'openai' },
        active: { type: 'boolean', example: true },
        openai: {
          type: 'object',
          properties: {
            model: { type: 'string', example: 'gpt-4o-mini' },
            temperature: { type: 'number', example: 0.7 },
            topP: { type: 'number', example: 1.0 },
            maxTokens: { type: 'number', example: 1024 },
            stream: { type: 'boolean', example: true }
          }
        },
        ui: {
          type: 'object',
          properties: {
            theme: { type: 'string', enum: ['light', 'dark'], example: 'light' },
            position: { type: 'string', enum: ['bottom-right', 'bottom-left'], example: 'bottom-right' },
            primaryColor: { type: 'string', example: '#0ea5e9' },
            welcomeMessage: { type: 'string', example: 'Hola, ¿en qué puedo ayudarte?' },
            rounded: { type: 'boolean', example: true },
            width: { type: 'number', example: 360 },
            height: { type: 'number', example: 520 },
            launcherIcon: { type: 'string', example: '💬' },
          }
        },
        vectorstore: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', example: true },
            collection: { type: 'string', example: 'documents' },
            vectorSize: { type: 'number', example: 1536 }
          }
        }
      },
      required: ['name', 'systemPrompt', 'llmProvider']
    }
  })
  async create(
    @Body() createChatbotDto: CreateChatbotDto,
    @Req() req?: any
  ) {
    try {
      this.logger.debug('=== INICIO CREATE CHATBOT ===');
      this.logger.debug('Request body:', JSON.stringify(createChatbotDto, null, 2));
      this.logger.debug('User info:', JSON.stringify(req.user, null, 2));
      
      const result = await this.service.create(createChatbotDto, undefined, req.user);
      
      this.logger.debug('=== CHATBOT CREADO EXITOSAMENTE ===');
      this.logger.debug('Result:', JSON.stringify(result, null, 2));
      
      return result;
    } catch (error) {
      this.logger.error('=== ERROR CREANDO CHATBOT ===');
      this.logger.error('Error:', error);
      this.logger.error('Stack:', error.stack);
      throw error;
    }
  }

  @Get()
  @ApiOperation({ summary: 'Listar chatbots' })
  async findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener chatbot por id' })
  async findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar chatbot',
    description:
      'Actualiza campos del chatbot. Para cambiar el avatar usa el endpoint POST /chatbots/{id}/avatar. ' +
      'Si envías un campo ui parcial, se fusiona con los valores actuales y los defaults.'
  })
  @Auth({ roles: [ROLES.Admin] })
  @ApiBody({
    description: 'Actualizar parcialmente campos del chatbot',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        systemPrompt: { type: 'string' },
        llmProvider: { type: 'string', enum: ['openai', 'gemini', 'anthropic'] },
        avatar: { type: 'string', example: 'https://example.com/new-avatar.png' },
        active: { type: 'boolean' },
        openai: { type: 'object' },
        gemini: { type: 'object' },
        anthropic: { type: 'object' },
        ui: {
          type: 'object',
          properties: {
            theme: { type: 'string', enum: ['light', 'dark'] },
            position: { type: 'string', enum: ['bottom-right', 'bottom-left'] },
            primaryColor: { type: 'string' },
            welcomeMessage: { type: 'string' },
            rounded: { type: 'boolean' },
            width: { type: 'number' },
            height: { type: 'number' },
            launcherIcon: { type: 'string' },
          }
        }
      }
    }
  })
  async update(@Param('id') id: string, @Body() dto: UpdateChatbotDto) {
    return this.service.update(id, dto);
  }

  @Post(':id/avatar')
  @ApiOperation({
    summary: 'Subir/actualizar avatar del chatbot',
    description:
      'Carga un archivo de imagen para usar como avatar del chatbot. ' +
      'Formatos permitidos: png, jpg, jpeg, webp. Tamaño máximo: 5MB.'
  })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Sube un archivo de imagen para usar como avatar (png, jpg, jpeg, webp). Máx 5MB.',
    schema: {
      type: 'object',
      properties: {
        avatar: { type: 'string', format: 'binary' }
      },
      required: ['avatar']
    }
  })
  @UseInterceptors(FileInterceptor('avatar', {
    storage: memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
      const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
      if (allowed.includes(file.mimetype)) return cb(null, true);
      return cb(new Error('Formato no permitido. Usa png, jpg, jpeg o webp.'), false);
    }
  }))
  async uploadAvatar(
    @Param('id') id: string,
    @UploadedFile() avatar: Express.Multer.File,
    @Req() req: any
  ) {
    return this.service.updateAvatar(id, avatar, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar chatbot' })
  @Auth({ roles: [ROLES.Admin] })
  async remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  // --- Vectorstore por Chatbot (RAG por bot) ---
  @Post(':id/upload-file')
  @ApiOperation({ summary: 'Subir y procesar archivo para vectorstore de un chatbot específico' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Archivo a procesar (PDF, DOC, TXT) - se extrae texto, divide en chunks, genera embeddings e inserta en Qdrant',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Archivo a subir y procesar'
        }
      }
    }
  })
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
      const allowed = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ];
      if (allowed.includes(file.mimetype)) return cb(null, true);
      return cb(new Error('Formato no permitido. Usa PDF, DOC, DOCX o TXT.'), false);
    }
  }))
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async uploadFileForBot(
    @Param('id') id: string, 
    @UploadedFile() file: Express.Multer.File
  ) {
    this.logger.debug('=== INICIO uploadFileForBot ===');
    this.logger.debug(`Chatbot ID: ${id}`);
    this.logger.debug(`File received: ${file ? 'YES' : 'NO'}`);
    if (file) {
      this.logger.debug(`File details: name=${file.originalname}, size=${file.size}, mime=${file.mimetype}`);
    }
    
    const bot = await this.service.findOne(id);
    if (!bot) {
      this.logger.error(`Chatbot not found: ${id}`);
      throw new NotFoundException('Chatbot no encontrado');
    }
    
    this.logger.debug(`Bot found: ${bot.name}, vectorstore enabled: ${bot.vectorstore?.enabled}`);
    
    if (!bot.vectorstore?.enabled) {
      this.logger.debug('Vectorstore disabled, returning early');
      return { processed: 0, disabled: true };
    }

    this.logger.debug('Calling service.processAndUploadFile...');
    const result = await this.service.processAndUploadFile(bot, file);
    this.logger.debug('=== uploadFileForBot COMPLETADO ===');
    return result;
  }

  @Post(':id/vectorstore/query')
  @ApiOperation({ summary: 'Consulta por vector dentro de la colección del chatbot' })
  @ApiBody({
    description: 'Recupera los documentos más similares usando el vector de consulta en la colección del chatbot.',
    schema: {
      type: 'object',
      properties: {
        vector: { type: 'array', items: { type: 'number' }, example: [0.0123, -0.0045, 0.0789], description: 'Vector embedding del query' },
        topK: { type: 'number', example: 5 }
      },
      required: ['vector']
    }
  })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor, ROLES.User] })
  async queryForBot(@Param('id') id: string, @Body() dto: QueryEmbeddingsDto) {
    const bot = await this.service.findOne(id);
    if (!bot) return { matches: [], error: 'not_found' };
    if (!bot.vectorstore?.enabled) return { matches: [], disabled: true };

    return this.vectorstore.query(dto, {
      collection: bot.vectorstore.collection,
      vectorSize: bot.vectorstore.vectorSize,
    });
  }
}
