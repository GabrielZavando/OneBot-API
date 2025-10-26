import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../firebase/firebase.service';
import { LoggerService } from '../core/utils/logger.service';
import { 
  Profile, 
  LlmProfile, 
  VectorstoreProfile, 
  UiProfile 
} from './interfaces/profile.interface';
import {
  ProfileResponseType,
  LlmProfileResponse,
  VectorstoreProfileResponse,
  UiProfileResponse,
  CreateProfileResponse,
  UpdateProfileResponse,
} from './interfaces/profile-response.interface';
import { CreateLlmProfileDto } from './dto/create-llm-profile.dto';
import { CreateVectorstoreProfileDto } from './dto/create-vectorstore-profile.dto';
import { CreateUiProfileDto } from './dto/create-ui-profile.dto';
import {
  UpdateLlmProfileDto,
  UpdateVectorstoreProfileDto,
  UpdateUiProfileDto,
} from './dto/update-profile.dto';
import { formatForAPI, fromDate, toDate } from '../core/utils/timestamp.utils';
import { ProfilesListResponse } from './interfaces/profile-response.interface';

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
  async createLlmProfile(dto: CreateLlmProfileDto, userId: string): Promise<LlmProfileResponse> {
    try {
      const profileData = {
        ...dto,
        type: 'llm' as const,
        id: this.firebaseService.collection(this.collection).doc().id,
        ownerId: userId,
        isActive: dto.isActive ?? true,
        createdAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
        createdBy: userId,
        updatedBy: userId,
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

      // Convertir a respuesta
      return this.convertLlmProfileToResponse(profileData as LlmProfile);
    } catch (error) {
      this.loggerService.error('Failed to create LLM profile', error.stack, 'ProfilesService');
      throw error;
    }
  }

  /**
   * Crear un perfil de Vectorstore
   */
  async createVectorstoreProfile(dto: CreateVectorstoreProfileDto, userId: string): Promise<VectorstoreProfileResponse> {
    try {
      const profileData = {
        ...dto,
        type: 'vectorstore' as const,
        id: this.firebaseService.collection(this.collection).doc().id,
        ownerId: userId,
        isActive: dto.isActive ?? true,
        createdAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
        createdBy: userId,
        updatedBy: userId,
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

      // Convertir a respuesta
      return this.convertVectorstoreProfileToResponse(profileData as VectorstoreProfile);
    } catch (error) {
      this.loggerService.error('Failed to create vectorstore profile', error.stack, 'ProfilesService');
      throw error;
    }
  }

  /**
   * Crear un perfil de UI
   */
  async createUiProfile(dto: CreateUiProfileDto, userId: string): Promise<UiProfileResponse> {
    try {
      const profileData = {
        ...dto,
        type: 'ui' as const,
        id: this.firebaseService.collection(this.collection).doc().id,
        ownerId: userId,
        isActive: dto.isActive ?? true,
        createdAt: this.firebaseService.timestamp(),
        updatedAt: this.firebaseService.timestamp(),
        createdBy: userId,
        updatedBy: userId,
      };

      const docRef = this.firebaseService.doc(`${this.collection}/${profileData.id}`);
      await docRef.set(profileData);

      this.loggerService.log('UI profile created', 'ProfilesService', {
        profileId: profileData.id,
        theme: dto.config.theme,
      });

      // Convertir a respuesta
      return this.convertUiProfileToResponse(profileData as UiProfile);
    } catch (error) {
      this.loggerService.error('Failed to create UI profile', error.stack, 'ProfilesService');
      throw error;
    }
  }

  /**
   * Obtener perfiles por owner y tipo con paginación
   */
  async findByOwnerAndType(
    ownerId: string,
    type?: 'llm' | 'vectorstore' | 'ui',
    limit: number = 10,
    cursor?: string,
  ): Promise<ProfilesListResponse> {
    try {
      // Query base
      let baseQuery = this.firebaseService
        .collection(this.collection)
        .where('ownerId', '==', ownerId);

      if (type) {
        baseQuery = baseQuery.where('type', '==', type);
      }
      
      // Ordenamiento estable: createdAt DESC, luego documentId DESC
      let query = baseQuery
        .orderBy('createdAt', 'desc')
        .orderBy(admin.firestore.FieldPath.documentId(), 'desc')
        .limit(limit);

      // Aplicar cursor si existe
      if (cursor) {
        const decoded = this.decodeCursor(cursor);
        const ts = fromDate(new Date(decoded.ts));
        query = query.startAfter(ts, decoded.id);
      }

      const snapshot = await query.get();

      const profiles = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Profile[];

      // Convertir a respuestas
      const profileResponses = profiles.map(profile => this.convertProfileToResponse(profile));

      // Calcular nextCursor y hasMore (si llegó exactamente 'limit' docs, asumimos que puede haber más)
      let nextCursor: string | undefined = undefined;
      let hasMore = false;
      if (snapshot.docs.length === limit) {
        const lastDoc = snapshot.docs[snapshot.docs.length - 1];
        const lastCreatedAt = lastDoc.get('createdAt');
        nextCursor = this.encodeCursor(lastCreatedAt, lastDoc.id);
        hasMore = true;
      }

      return {
        profiles: profileResponses,
        limit,
        hasMore,
        nextCursor,
      };
    } catch (error) {
      // Log explícito del mensaje/detalles del error (incluye enlaces de índices de Firestore si aplica)
      this.loggerService.error('Failed to get profiles', error.stack, 'ProfilesService', { 
        ownerId, 
        type,
        errorMessage: (error as any)?.message,
        errorDetails: (error as any)?.details,
      });
      throw error;
    }
  }

  /**
   * Codifica un cursor basado en createdAt y documentId (URL-safe)
   */
  private encodeCursor(createdAt: any, id: string): string {
    const date = toDate(createdAt);
    const payload = JSON.stringify({ ts: date.getTime(), id });
    const b64 = Buffer.from(payload).toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  /**
   * Decodifica el cursor URL-safe a su estructura
   */
  private decodeCursor(cursor: string): { ts: number; id: string } {
    const b64 = cursor.replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(b64, 'base64').toString('utf8');
    const obj = JSON.parse(json);
    if (!obj || typeof obj.ts !== 'number' || typeof obj.id !== 'string') {
      throw new Error('Invalid cursor');
    }
    return obj as { ts: number; id: string };
  }

  /**
   * Obtener un perfil por ID
   */
  async findOne(id: string, userId?: string): Promise<ProfileResponseType> {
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

      // Convertir a respuesta
      return this.convertProfileToResponse(profile);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.loggerService.error('Failed to get profile', error.stack, 'ProfilesService', { id, userId });
      throw error;
    }
  }

  /**
   * Obtener un perfil (versión interna para operaciones)
   */
  private async findOneInternal(id: string, userId?: string): Promise<Profile> {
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
      this.loggerService.error('Failed to find profile', error.stack, 'ProfilesService');
      throw error;
    }
  }

  /**
   * Actualizar un perfil LLM
   */
  async updateLlmProfile(id: string, dto: UpdateLlmProfileDto, userId: string): Promise<LlmProfileResponse> {
    const existingProfile = await this.findOneInternal(id, userId) as LlmProfile;
    
    const updateData: any = {
      ...dto,
      updatedAt: this.firebaseService.timestamp(),
      updatedBy: userId,
    };

    // Cifrar nueva API key si se proporciona
    if (dto.apiKey) {
      updateData.apiKey = await this.encryptApiKey(dto.apiKey);
    }

    const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
    await docRef.update(updateData);

    this.loggerService.log('LLM profile updated', 'ProfilesService', { profileId: id });

    // Obtener perfil actualizado y convertir a respuesta
    const updatedProfile = { ...existingProfile, ...updateData } as LlmProfile;
    return this.convertLlmProfileToResponse(updatedProfile);
  }

  /**
   * Actualizar un perfil Vectorstore
   */
  async updateVectorstoreProfile(id: string, dto: UpdateVectorstoreProfileDto, userId: string): Promise<VectorstoreProfileResponse> {
    const existingProfile = await this.findOneInternal(id, userId) as VectorstoreProfile;
    
    const updateData: any = {
      ...dto,
      updatedAt: this.firebaseService.timestamp(),
      updatedBy: userId,
    };

    // Cifrar nueva API key si se proporciona
    if (dto.apiKey) {
      updateData.apiKey = await this.encryptApiKey(dto.apiKey);
    }

    const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
    await docRef.update(updateData);

    this.loggerService.log('Vectorstore profile updated', 'ProfilesService', { profileId: id });

    // Obtener perfil actualizado y convertir a respuesta
    const updatedProfile = { ...existingProfile, ...updateData } as VectorstoreProfile;
    return this.convertVectorstoreProfileToResponse(updatedProfile);
  }

  /**
   * Actualizar un perfil UI
   */
  async updateUiProfile(id: string, dto: UpdateUiProfileDto, userId: string): Promise<UiProfileResponse> {
    const existingProfile = await this.findOneInternal(id, userId) as UiProfile;
    
    const updateData: any = {
      ...dto,
      updatedAt: this.firebaseService.timestamp(),
      updatedBy: userId,
    };

    const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
    await docRef.update(updateData);

    this.loggerService.log('UI profile updated', 'ProfilesService', { profileId: id });

    // Obtener perfil actualizado y convertir a respuesta
    const updatedProfile = { ...existingProfile, ...updateData } as UiProfile;
    return this.convertUiProfileToResponse(updatedProfile);
  }

  /**
   * Eliminar un perfil.
   * Verifica que ningún bot esté usando este perfil antes de eliminarlo.
   */
  async remove(id: string, userId: string): Promise<void> {
    const profile = await this.findOneInternal(id, userId); // Verificar existencia y ownership

    // Verificar si algún bot está usando este perfil
    await this.checkProfileDependencies(id, profile.type);

    const docRef = this.firebaseService.doc(`${this.collection}/${id}`);
    await docRef.delete();

    this.loggerService.log('Profile deleted', 'ProfilesService', { profileId: id, type: profile.type });
  }

  /**
   * Verifica si algún bot está usando este perfil.
   * Lanza excepción si encuentra dependencias.
   */
  private async checkProfileDependencies(profileId: string, profileType: 'llm' | 'vectorstore' | 'ui'): Promise<void> {
    const botsCollection = 'bots';
    let fieldName: string;

    switch (profileType) {
      case 'llm':
        fieldName = 'llmProfileId';
        break;
      case 'vectorstore':
        fieldName = 'vectorstoreProfileId';
        break;
      case 'ui':
        fieldName = 'uiProfileId';
        break;
    }

    const snapshot = await this.firebaseService
      .collection(botsCollection)
      .where(fieldName, '==', profileId)
      .limit(1)
      .get();

    if (!snapshot.empty) {
      const botNames = snapshot.docs.map(doc => doc.data().name).join(', ');
      throw new ForbiddenException(
        `No se puede eliminar el perfil porque está siendo usado por los siguientes bots: ${botNames}`
      );
    }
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

  /**
   * Convertir perfil LLM a respuesta
   */
  private convertLlmProfileToResponse(profile: LlmProfile): LlmProfileResponse {
    return {
      id: profile.id,
      name: profile.name,
      description: profile.description,
      ownerId: profile.ownerId,
      isActive: profile.isActive,
      createdAt: formatForAPI(profile.createdAt),
      updatedAt: formatForAPI(profile.updatedAt),
      createdBy: profile.createdBy,
      updatedBy: profile.updatedBy,
      type: 'llm',
      provider: profile.provider,
      model: profile.model,
      hasApiKey: !!profile.apiKey,
      config: profile.config,
    };
  }

  /**
   * Convertir perfil Vectorstore a respuesta
   */
  private convertVectorstoreProfileToResponse(profile: VectorstoreProfile): VectorstoreProfileResponse {
    return {
      id: profile.id,
      name: profile.name,
      description: profile.description,
      ownerId: profile.ownerId,
      isActive: profile.isActive,
      createdAt: formatForAPI(profile.createdAt),
      updatedAt: formatForAPI(profile.updatedAt),
      createdBy: profile.createdBy,
      updatedBy: profile.updatedBy,
      type: 'vectorstore',
      provider: profile.provider,
      hasApiKey: !!profile.config.apiKey,
      config: {
        url: profile.config.url,
        collectionName: profile.config.collectionName,
        dimensions: profile.config.dimensions,
        metric: profile.config.metric,
        topK: profile.config.topK,
        scoreThreshold: profile.config.scoreThreshold,
      },
    };
  }

  /**
   * Convertir perfil UI a respuesta
   */
  private convertUiProfileToResponse(profile: UiProfile): UiProfileResponse {
    return {
      id: profile.id,
      name: profile.name,
      description: profile.description,
      ownerId: profile.ownerId,
      isActive: profile.isActive,
      createdAt: formatForAPI(profile.createdAt),
      updatedAt: formatForAPI(profile.updatedAt),
      createdBy: profile.createdBy,
      updatedBy: profile.updatedBy,
      type: 'ui',
      config: profile.config,
    };
  }

  /**
   * Convertir perfil genérico a respuesta
   */
  private convertProfileToResponse(profile: Profile): ProfileResponseType {
    switch (profile.type) {
      case 'llm':
        return this.convertLlmProfileToResponse(profile as LlmProfile);
      case 'vectorstore':
        return this.convertVectorstoreProfileToResponse(profile as VectorstoreProfile);
      case 'ui':
        return this.convertUiProfileToResponse(profile as UiProfile);
      default:
        throw new Error(`Unknown profile type: ${(profile as any).type}`);
    }
  }
}