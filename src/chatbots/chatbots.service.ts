import { Injectable, Inject, Logger, BadRequestException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { VectorstoreService } from '../vectorstore/vectorstore.service';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { CreateChatbotDto } from './dto/create-chatbot.dto';
import { UpdateChatbotDto } from './dto/update-chatbot.dto';
import { Chatbot, ChatbotWidget } from './interfaces/chatbot.interface';
import { ConfigService } from '@nestjs/config';
import * as pdfParse from 'pdf-parse';
import * as mammoth from 'mammoth';
import { randomUUID } from 'crypto';

@Injectable()
export class ChatbotsService {
  private readonly logger = new Logger(ChatbotsService.name);
  constructor(
    private readonly firebase: FirebaseService,
    private readonly config: ConfigService,
    @Inject(VectorstoreService) private readonly vectorstoreService?: VectorstoreService,
    private readonly embeddings?: EmbeddingsService,
  ) {}

  private collection() {
    return this.firebase.getFirestore().collection('chatbots');
  }

  // Avatar por defecto desde env o fallback estático
  private getDefaultAvatarUrl(): string {
    return (
      this.config.get<string>('DEFAULT_AVATAR_URL') ||
      'https://cdn.onebot.ai/avatars/default-bot.png'
    );
  }

  private getDefaultUi() {
    return {
      theme: 'light',
      position: 'bottom-right',
      primaryColor: '#0ea5e9',
      welcomeMessage: 'Hola, ¿en qué puedo ayudarte?',
      rounded: true,
      width: 360,
      height: 520,
      launcherIcon: '💬',
    };
  }

  async create(dto: CreateChatbotDto, avatar?: Express.Multer.File, user?: any) {
    // Extraer la configuración específica del proveedor y convertir a objeto plano
    let providerConfig = {};
    switch (dto.llmProvider) {
      case 'openai':
        providerConfig = dto.openai ? JSON.parse(JSON.stringify(dto.openai)) : {};
        break;
      case 'gemini':
        providerConfig = dto.gemini ? JSON.parse(JSON.stringify(dto.gemini)) : {};
        break;
      case 'anthropic':
        providerConfig = dto.anthropic ? JSON.parse(JSON.stringify(dto.anthropic)) : {};
        break;
    }

  // Política: en creación siempre usamos avatar por defecto
  const avatarUrl = this.getDefaultAvatarUrl();

    // Normalizar vectorstore usando defaults desde config (ai.qdrant)
    const qdrantCollection = this.config.get<string>('ai.qdrant.collection') || 'documents';
    const qdrantVectorSize = this.config.get<number>('ai.qdrant.vectorSize') || 1536;
    const incomingVs = dto.vectorstore ? JSON.parse(JSON.stringify(dto.vectorstore)) : undefined;
    const vectorstoreConfig = {
      enabled: Boolean(incomingVs?.enabled) || false,
      collection: incomingVs?.collection ?? qdrantCollection,
      vectorSize: incomingVs?.vectorSize ?? qdrantVectorSize,
    };

    const data = {
      name: dto.name,
      description: dto.description,
      systemPrompt: dto.systemPrompt,
      avatarUrl,
      llmProvider: dto.llmProvider,
      providerConfig,
      vectorstore: vectorstoreConfig,
  ui: dto.ui ? { ...this.getDefaultUi(), ...JSON.parse(JSON.stringify(dto.ui)) } : this.getDefaultUi(),
      active: dto.active ?? true,
      ownerId: user?.uid || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    // Quitar undefined y aplanar posibles DTOs
    const sanitized = JSON.parse(JSON.stringify(data));
    const ref = await this.collection().add(sanitized);
    const id = ref.id;

    // Si vectorstore está habilitado, asegurar colección en Qdrant (si el provider lo soporta)
  if (vectorstoreConfig.enabled && this.vectorstoreService?.ensureCollection) {
      try {
    await this.vectorstoreService.ensureCollection(vectorstoreConfig.collection, vectorstoreConfig.vectorSize);
      } catch (err) {
        this.logger.warn(`No se pudo asegurar colección en vectorstore: ${err.message}`);
      }
    }

    const result: Chatbot = { id, ...data } as Chatbot;
    
    // Generar enlaces del widget
    const baseUrl = process.env.API_URL || 'http://localhost:3000';
    result.widget = {
      scriptUrl: `${baseUrl}/api/v1/embed/widget/${id}.js`,
      previewUrl: `${baseUrl}/api/v1/embed/preview/${id}`,
      configUrl: `${baseUrl}/api/v1/embed/config/${id}`,
      embedCode: `<script src="${baseUrl}/api/v1/embed/widget/${id}.js"></script>`
    };

    return result;
  }

  async findAll(): Promise<Chatbot[]> {
    const snap = await this.collection().get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Chatbot));
  }

  async findOne(id: string): Promise<Chatbot | null> {
    const doc = await this.collection().doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as Chatbot;
  }

  async update(id: string, dto: UpdateChatbotDto): Promise<Chatbot | null> {
    const docRef = this.collection().doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;

    const current = snap.data() as any;
    const plainDto: any = JSON.parse(JSON.stringify(dto));

    // Mapear avatar -> avatarUrl cuando se provee como URL
    if (plainDto.avatar !== undefined) {
      plainDto.avatarUrl = plainDto.avatar;
      delete plainDto.avatar;
    }

    // Merge seguro de UI si se envía
    if (dto.ui !== undefined) {
      const mergedUi = { ...this.getDefaultUi(), ...(current?.ui || {}), ...JSON.parse(JSON.stringify(dto.ui)) };
      plainDto.ui = mergedUi;
    } else {
      // No tocar UI si no viene
      delete plainDto.ui;
    }

    await docRef.update({ ...plainDto, updatedAt: new Date().toISOString() });
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.collection().doc(id).delete();
    return { id };
  }

  async updateAvatar(id: string, avatar: Express.Multer.File, user?: any): Promise<Chatbot | null> {
    if (!avatar) {
      throw new BadRequestException('Archivo avatar es requerido');
    }

    try {
      const storage = this.firebase.getStorage();
      const bucket = storage.bucket(); // Usa el bucket por defecto configurado

      const safeOriginal = avatar.originalname?.replace(/[^a-zA-Z0-9_.-]/g, '_') || 'avatar.png';
      const fileName = `${Date.now()}_${safeOriginal}`;
      const filePath = `avatars/${id}/${fileName}`;
      const file = bucket.file(filePath);

      await file.save(avatar.buffer, {
        metadata: {
          contentType: avatar.mimetype,
          metadata: {
            uploadedBy: user?.uid || 'system',
            chatbotId: id,
          },
        },
      });

      await file.makePublic();
      const avatarUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;

      await this.collection().doc(id).update({ avatarUrl, updatedAt: new Date().toISOString() });
      return this.findOne(id);
    } catch (err) {
      this.logger.error(`Error actualizando avatar del chatbot ${id}: ${err.message}`);
      throw err;
    }
  }

  async processAndUploadFile(bot: Chatbot, file: Express.Multer.File) {
    this.logger.debug('=== INICIO processAndUploadFile ===');
    this.logger.debug(`Bot ID: ${bot.id}, File: ${file?.originalname}, Size: ${file?.size}, MimeType: ${file?.mimetype}`);
    
    if (!file) {
      this.logger.error('No se recibió archivo');
      throw new BadRequestException('No se recibió archivo');
    }
    
    if (!this.embeddings) {
      this.logger.error('Servicio de embeddings no disponible');
      throw new BadRequestException('Servicio de embeddings no disponible');
    }
    if (!this.vectorstoreService) {
      this.logger.error('Servicio de vectorstore no disponible');
      throw new BadRequestException('Servicio de vectorstore no disponible');
    }
    if (!bot.vectorstore?.enabled) {
      this.logger.error('Vectorstore no habilitado para este chatbot');
      throw new BadRequestException('Vectorstore no habilitado para este chatbot');
    }

    try {
      this.logger.debug('1. Iniciando extracción de texto...');
      // 1. Extraer texto del archivo
      const text = await this.extractTextFromFile(file);
      this.logger.debug(`Texto extraído: ${text.length} caracteres`);
      
      this.logger.debug('2. Dividiendo en chunks...');
      // 2. Dividir en chunks
      const chunks = this.chunkText(text, 1000); // chunks de ~1000 caracteres
      this.logger.debug(`Chunks generados: ${chunks.length}`);
      
      this.logger.debug('3. Subiendo archivo a Storage...');
      // 3. Respaldar archivo original en Firebase Storage
      const fileUrl = await this.uploadFileToStorage(bot.id, file);
      this.logger.debug(`Archivo subido: ${fileUrl}`);
      
      this.logger.debug('4. Generando embeddings...');
      // 4. Generar embeddings y subir a Qdrant
      const vectors = await this.embeddings.embed(chunks);
      this.logger.debug(`Embeddings generados: ${vectors.length}`);
      
      const items = chunks.map((chunk, i) => ({
        id: randomUUID(),
        vector: vectors[i],
        payload: {
          source: file.originalname,
          mimetype: file.mimetype,
          chunkIndex: i,
          fileUrl,
          uploadedAt: new Date().toISOString(),
          originalId: `${file.originalname}-chunk-${i}`, // Mantener el ID original en el payload para referencia
        }
      }));

      this.logger.debug('5. Insertando en vectorstore...');
      await this.vectorstoreService.upsert({ items }, {
        collection: bot.vectorstore.collection,
        vectorSize: bot.vectorstore.vectorSize,
      });

      this.logger.debug('=== processAndUploadFile COMPLETADO ===');
      return {
        processed: chunks.length,
        fileUrl,
        filename: file.originalname,
        chunks: chunks.length
      };
    } catch (error) {
      this.logger.error(`Error procesando archivo: ${error.message}`);
      this.logger.error(`Stack trace: ${error.stack}`);
      throw new BadRequestException(`Error procesando archivo: ${error.message}`);
    }
  }

  private async extractTextFromFile(file: Express.Multer.File): Promise<string> {
    switch (file.mimetype) {
      case 'application/pdf':
        const pdfData = await pdfParse(file.buffer);
        return pdfData.text;
      
      case 'application/msword':
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        const docData = await mammoth.extractRawText({ buffer: file.buffer });
        return docData.value;
      
      case 'text/plain':
        return file.buffer.toString('utf-8');
      
      default:
        throw new BadRequestException(`Tipo de archivo no soportado: ${file.mimetype}`);
    }
  }

  private chunkText(text: string, maxChunkSize: number = 1000): string[] {
    const chunks: string[] = [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    let currentChunk = '';
    for (const sentence of sentences) {
      if (currentChunk.length + sentence.length <= maxChunkSize) {
        currentChunk += sentence + '.';
      } else {
        if (currentChunk) chunks.push(currentChunk.trim());
        currentChunk = sentence + '.';
      }
    }
    if (currentChunk) chunks.push(currentChunk.trim());
    
    return chunks.filter(chunk => chunk.length > 10); // filtrar chunks muy pequeños
  }

  private async uploadFileToStorage(chatbotId: string, file: Express.Multer.File): Promise<string> {
    const storage = this.firebase.getStorage();
      const bucket = storage.bucket(); // Usa el bucket por defecto configurado

    const safeOriginal = file.originalname?.replace(/[^a-zA-Z0-9_.-]/g, '_') || 'file.txt';
    const fileName = `${Date.now()}_${safeOriginal}`;
    const filePath = `chatbots/${chatbotId}/files/${fileName}`;
    const fileRef = bucket.file(filePath);

    await fileRef.save(file.buffer, {
      metadata: {
        contentType: file.mimetype,
        metadata: {
          chatbotId,
          originalName: file.originalname,
        },
      },
    });

    await fileRef.makePublic();
    return `https://storage.googleapis.com/${bucket.name}/${filePath}`;
  }
}
