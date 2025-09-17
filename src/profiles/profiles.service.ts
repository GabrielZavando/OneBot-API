import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { LoggerService } from '../core/utils/logger.service';
import { 
  Profile, 
  LlmProfile, 
  VectorstoreProfile, 
  UiProfile 
} from './interfaces/profile.interface';
import { CreateLlmProfileDto } from './dto/create-llm-profile.dto';
import { CreateVectorstoreProfileDto } from './dto/create-vectorstore-profile.dto';
import { CreateUiProfileDto } from './dto/create-ui-profile.dto';
import {
  UpdateLlmProfileDto,
  UpdateVectorstoreProfileDto,
  UpdateUiProfileDto,
} from './dto/update-profile.dto';

/**
 * Profiles Service - CRUD de perfiles
 * 
 * Responsabilidades:
 * - Gestión de perfiles LLM, Vectorstore y UI
 * - Reutilización y versionado de configuraciones
 * - Cifrado de claves sensibles
 * - Control de acceso por owner
 */
@Injectable()
export class ProfilesService {
  private readonly collection = 'profiles';

  constructor(
    private readonly firebaseService: FirebaseService,
    private readonly loggerService: LoggerService,
  ) {}

  /**
   * Crear un perfil LLM
   */
  async createLlmProfile(dto: CreateLlmProfileDto, userId: string): Promise<LlmProfile> {
    try {
      const profileData = {
        ...dto,
        type: 'llm' as const,
        id: this.firebaseService.collection(this.collection).doc().id,
        ownerId: userId,
        isActive: dto.isActive ?? true,
        createdAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
      };

      // Cifrar API key si existe
      if (dto.apiKey) {
        profileData.apiKey = await this.encryptApiKey(dto.apiKey);
      }

      const docRef = this.firebaseService.doc(`${this.collection}/${profileData.id}`);
      await docRef.set(profileData);

      this.loggerService.log('LLM profile created', 'ProfilesService', {
        profileId: profileData.id,
        provider: dto.provider,
        model: dto.model,
      });

      return profileData as LlmProfile;
    } catch (error) {
      this.loggerService.error('Failed to create LLM profile', error.stack, 'ProfilesService');
      throw error;
    }
  }

  /**
   * Crear un perfil de Vectorstore
   */
  async createVectorstoreProfile(dto: CreateVectorstoreProfileDto, userId: string): Promise<VectorstoreProfile> {
    try {
      const profileData = {
        ...dto,
        type: 'vectorstore' as const,
        id: this.firebaseService.collection(this.collection).doc().id,
        ownerId: userId,
        isActive: dto.isActive ?? true,
        createdAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
      };

      // Cifrar API key si existe en config
      if (dto.config.apiKey) {
        profileData.config = {
          ...dto.config,
          apiKey: await this.encryptApiKey(dto.config.apiKey),
        };
      }

      const docRef = this.firebaseService.doc(`${this.collection}/${profileData.id}`);
      await docRef.set(profileData);

      this.loggerService.log('Vectorstore profile created', 'ProfilesService', {
        profileId: profileData.id,
        provider: dto.provider,
      });

      return profileData as VectorstoreProfile;
    } catch (error) {
      this.loggerService.error('Failed to create vectorstore profile', error.stack, 'ProfilesService');
      throw error;
    }
  }

  /**
   * Crear un perfil de UI
   */
  async createUiProfile(dto: CreateUiProfileDto, userId: string): Promise<UiProfile> {
    try {
      const profileData = {
        ...dto,
        type: 'ui' as const,
        id: this.firebaseService.collection(this.collection).doc().id,
        ownerId: userId,
        isActive: dto.isActive ?? true,
        createdAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
      };

      const docRef = this.firebaseService.doc(`${this.collection}/${profileData.id}`);
      await docRef.set(profileData);

      this.loggerService.log('UI profile created', 'ProfilesService', {
        profileId: profileData.id,
        theme: dto.config.theme,
      });

      return profileData as UiProfile;
    } catch (error) {
      this.loggerService.error('Failed to create UI profile', error.stack, 'ProfilesService');
      throw error;
    }
  }

  /**
   * Obtener perfiles por owner y tipo
   */
  async findByOwnerAndType(ownerId: string, type?: 'llm' | 'vectorstore' | 'ui'): Promise<Profile[]> {
    try {
      let query = this.firebaseService
        .collection(this.collection)
        .where('ownerId', '==', ownerId);

      if (type) {
        query = query.where('type', '==', type);
      }

      const snapshot = await query.orderBy('createdAt', 'desc').get();

      const profiles = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Profile[];

      return profiles;
    } catch (error) {
      this.loggerService.error('Failed to get profiles', error.stack, 'ProfilesService', { ownerId, type });
      throw error;
    }
  }

  /**
   * Obtener un perfil por ID
   */
  async findOne(id: string, userId?: string): Promise<Profile> {
    try {
      const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
      const doc = await docRef.get();

      if (!doc.exists) {
        throw new NotFoundException(`Profile with ID ${id} not found`);
      }

      const profile = { id: doc.id, ...doc.data() } as Profile;

      // Verificar ownership si se proporciona userId
      if (userId && profile.ownerId !== userId) {
        throw new ForbiddenException('Access denied to this profile');
      }

      return profile;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.loggerService.error('Failed to get profile', error.stack, 'ProfilesService', { id, userId });
      throw error;
    }
  }

  /**
   * Actualizar un perfil LLM
   */
  async updateLlmProfile(id: string, dto: UpdateLlmProfileDto, userId: string): Promise<LlmProfile> {
    const existingProfile = await this.findOne(id, userId) as LlmProfile;
    
    const updateData: any = {
      ...dto,
      updatedAt: this.firebaseService.timestamp(),
    };

    // Cifrar nueva API key si se proporciona
    if (dto.apiKey) {
      updateData.apiKey = await this.encryptApiKey(dto.apiKey);
    }

    const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
    await docRef.update(updateData);

    this.loggerService.log('LLM profile updated', 'ProfilesService', { profileId: id });

    return { ...existingProfile, ...updateData } as LlmProfile;
  }

  /**
   * Eliminar un perfil
   */
  async remove(id: string, userId: string): Promise<void> {
    await this.findOne(id, userId); // Verificar existencia y ownership

    const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
    await docRef.delete();

    this.loggerService.log('Profile deleted', 'ProfilesService', { profileId: id });
  }

  /**
   * Cifrar API key (implementación básica)
   */
  private async encryptApiKey(apiKey: string): Promise<string> {
    // En producción, usar una librería de cifrado real
    // Por ahora, solo codificar en base64 como placeholder
    return Buffer.from(apiKey).toString('base64');
  }

  /**
   * Descifrar API key
   */
  private async decryptApiKey(encryptedKey: string): Promise<string> {
    // En producción, usar descifrado real
    return Buffer.from(encryptedKey, 'base64').toString();
  }
}