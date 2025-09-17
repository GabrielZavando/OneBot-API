import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { LoggerService } from '../core/utils/logger.service';
import { CreateBotDto } from './dto/create-bot.dto';
import { UpdateBotDto } from './dto/update-bot.dto';
import { Bot } from './interfaces/bot.interface';

/**
 * Bots Service - CRUD de bots
 * 
 * Responsabilidades:
 * - Gestión de identidad de bots
 * - Referencias a perfiles (LLM, Vectorstore, UI)
 * - Configuración de orquestación
 * - Control de acceso por owner
 */
@Injectable()
export class BotsService {
  private readonly collection = 'bots';

  constructor(
    private readonly firebaseService: FirebaseService,
    private readonly loggerService: LoggerService,
  ) {}

  /**
   * Crear un nuevo bot
   */
  async create(createBotDto: CreateBotDto, userId: string): Promise<Bot> {
    try {
      const botData = {
        ...createBotDto,
        ownerId: userId, // Asegurar que el owner es el usuario actual
        id: this.firebaseService.collection(this.collection).doc().id,
        createdAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
      };

      const docRef = this.firebaseService.doc(`${this.collection}/${botData.id}`);
      await docRef.set(botData);

      this.loggerService.log('Bot created', 'BotsService', {
        botId: botData.id,
        ownerId: userId,
        name: botData.name,
      });

      return botData as Bot;
    } catch (error) {
      this.loggerService.error('Failed to create bot', error.stack, 'BotsService');
      throw error;
    }
  }

  /**
   * Obtener todos los bots del usuario
   */
  async findByOwner(ownerId: string): Promise<Bot[]> {
    try {
      const snapshot = await this.firebaseService
        .collection(this.collection)
        .where('ownerId', '==', ownerId)
        .orderBy('createdAt', 'desc')
        .get();

      const bots = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Bot[];

      return bots;
    } catch (error) {
      this.loggerService.error('Failed to get bots by owner', error.stack, 'BotsService', { ownerId });
      throw error;
    }
  }

  /**
   * Obtener un bot por ID
   */
  async findOne(id: string, userId?: string): Promise<Bot> {
    try {
      const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
      const doc = await docRef.get();

      if (!doc.exists) {
        throw new NotFoundException(`Bot with ID ${id} not found`);
      }

      const bot = { id: doc.id, ...doc.data() } as Bot;

      // Verificar ownership si se proporciona userId
      if (userId && bot.ownerId !== userId) {
        throw new ForbiddenException('Access denied to this bot');
      }

      return bot;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.loggerService.error('Failed to get bot', error.stack, 'BotsService', { id, userId });
      throw error;
    }
  }

  /**
   * Actualizar un bot
   */
  async update(id: string, updateBotDto: UpdateBotDto, userId: string): Promise<Bot> {
    try {
      // Verificar que el bot existe y pertenece al usuario
      const existingBot = await this.findOne(id, userId);

      const updateData = {
        ...updateBotDto,
        updatedAt: this.firebaseService.timestamp(),
      };

      const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
      await docRef.update(updateData);

      this.loggerService.log('Bot updated', 'BotsService', {
        botId: id,
        ownerId: userId,
        updates: Object.keys(updateBotDto),
      });

      return { ...existingBot, ...updateData } as Bot;
    } catch (error) {
      this.loggerService.error('Failed to update bot', error.stack, 'BotsService', { id, userId });
      throw error;
    }
  }

  /**
   * Eliminar un bot
   */
  async remove(id: string, userId: string): Promise<void> {
    try {
      // Verificar que el bot existe y pertenece al usuario
      await this.findOne(id, userId);

      const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
      await docRef.delete();

      this.loggerService.log('Bot deleted', 'BotsService', {
        botId: id,
        ownerId: userId,
      });
    } catch (error) {
      this.loggerService.error('Failed to delete bot', error.stack, 'BotsService', { id, userId });
      throw error;
    }
  }

  /**
   * Obtener configuración de orquestación de un bot
   */
  async getOrchestrationConfig(botId: string, userId?: string) {
    const bot = await this.findOne(botId, userId);
    
    // Aquí se podría obtener la configuración completa
    // resolviendo las referencias a los perfiles
    return {
      botId: bot.id,
      useVectorstore: bot.useVectorstore,
      llmProfileId: bot.llmProfileId,
      vectorstoreProfileId: bot.vectorstoreProfileId,
      uiProfileId: bot.uiProfileId,
      settings: bot.settings || {},
    };
  }

  /**
   * Verificar si un bot está activo
   */
  async isActive(botId: string): Promise<boolean> {
    try {
      const bot = await this.findOne(botId);
      return bot.isActive;
    } catch (error) {
      return false;
    }
  }
}