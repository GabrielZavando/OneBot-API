import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { CreateWidgetConfigDto, UpdateWidgetConfigDto, GeneratePreviewDto } from './dto/widget.dto';
import { WidgetConfig, WidgetPreview, WidgetAssets, DEFAULT_WIDGET_CONFIG } from './interfaces/widget.interface';
import { WidgetScriptService } from './services/widget-script.service';
import { WidgetAssetsService } from './services/widget-assets.service';
import { Timestamp } from 'firebase-admin/firestore';

/**
 * Servicio principal para gestión de widgets
 */
@Injectable()
export class UiService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly widgetScript: WidgetScriptService,
    private readonly widgetAssets: WidgetAssetsService,
  ) {}

  private get widgetConfigsCol() {
    return this.firebase.getFirestore().collection('widget_configs');
  }

  private get previewsCol() {
    return this.firebase.getFirestore().collection('widget_previews');
  }

  /**
   * Crear nueva configuración de widget
   */
  async createConfig(uid: string, dto: CreateWidgetConfigDto): Promise<WidgetConfig> {
    const now = new Date();
    
    const config: Omit<WidgetConfig, 'id'> = {
      botId: dto.botId,
      name: dto.name,
      theme: { ...DEFAULT_WIDGET_CONFIG.theme, ...dto.theme },
      layout: { ...DEFAULT_WIDGET_CONFIG.layout, ...dto.layout },
      branding: { ...DEFAULT_WIDGET_CONFIG.branding, ...dto.branding },
      behavior: { ...DEFAULT_WIDGET_CONFIG.behavior, ...dto.behavior },
      enabled: dto.enabled ?? DEFAULT_WIDGET_CONFIG.enabled,
      metadata: dto.metadata || {},
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await this.widgetConfigsCol.add({
      ...config,
      uid, // Asociar con el usuario
      createdAt: Timestamp.fromDate(now),
      updatedAt: Timestamp.fromDate(now),
    });

    return {
      id: docRef.id,
      ...config,
    };
  }

  /**
   * Actualizar configuración de widget
   */
  async updateConfig(uid: string, configId: string, dto: UpdateWidgetConfigDto): Promise<WidgetConfig> {
    const configDoc = await this.widgetConfigsCol.doc(configId).get();
    
    if (!configDoc.exists) {
      throw new NotFoundException('Widget configuration not found');
    }

    const configData = configDoc.data() as any;
    if (configData.uid !== uid) {
      throw new NotFoundException('Widget configuration not found');
    }

    const now = new Date();
    const updateData: any = {
      updatedAt: Timestamp.fromDate(now),
    };

    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.enabled !== undefined) updateData.enabled = dto.enabled;
    if (dto.metadata !== undefined) updateData.metadata = dto.metadata;

    // Actualizar secciones anidadas
    if (dto.theme) {
      Object.entries(dto.theme).forEach(([key, value]) => {
        updateData[`theme.${key}`] = value;
      });
    }

    if (dto.layout) {
      Object.entries(dto.layout).forEach(([key, value]) => {
        updateData[`layout.${key}`] = value;
      });
    }

    if (dto.branding) {
      Object.entries(dto.branding).forEach(([key, value]) => {
        updateData[`branding.${key}`] = value;
      });
    }

    if (dto.behavior) {
      Object.entries(dto.behavior).forEach(([key, value]) => {
        updateData[`behavior.${key}`] = value;
      });
    }

    await this.widgetConfigsCol.doc(configId).update(updateData);

    return this.findConfigById(uid, configId);
  }

  /**
   * Obtener configuración por ID
   */
  async findConfigById(uid: string, configId: string): Promise<WidgetConfig> {
    const configDoc = await this.widgetConfigsCol.doc(configId).get();
    
    if (!configDoc.exists) {
      throw new NotFoundException('Widget configuration not found');
    }

    const data = configDoc.data() as any;
    if (data.uid !== uid) {
      throw new NotFoundException('Widget configuration not found');
    }

    return {
      id: configDoc.id,
      ...data,
      createdAt: data.createdAt?.toDate() || data.createdAt,
      updatedAt: data.updatedAt?.toDate() || data.updatedAt,
    };
  }

  /**
   * Listar configuraciones del usuario
   */
  async findConfigsByUser(uid: string, botId?: string): Promise<WidgetConfig[]> {
    let query = this.widgetConfigsCol.where('uid', '==', uid);
    
    if (botId) {
      query = query.where('botId', '==', botId);
    }

    const snapshot = await query.orderBy('updatedAt', 'desc').get();
    
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || data.createdAt,
        updatedAt: data.updatedAt?.toDate() || data.updatedAt,
      };
    });
  }

  /**
   * Eliminar configuración
   */
  async deleteConfig(uid: string, configId: string): Promise<void> {
    // Verificar acceso
    await this.findConfigById(uid, configId);
    
    // Eliminar previews asociados
    const previewSnapshot = await this.previewsCol.where('configId', '==', configId).get();
    const batch = this.firebase.getFirestore().batch();
    
    previewSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    // Eliminar configuración
    batch.delete(this.widgetConfigsCol.doc(configId));
    
    await batch.commit();
  }

  /**
   * Generar preview del widget
   */
  async generatePreview(uid: string, configId: string, dto: GeneratePreviewDto = {}): Promise<WidgetPreview> {
    const config = await this.findConfigById(uid, configId);
    
    const expirationHours = dto.expirationHours || 24;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expirationHours * 60 * 60 * 1000);
    
    // Generar URLs y código
    const previewUrl = await this.widgetScript.generatePreviewUrl(config);
    const embedCode = await this.widgetScript.generateEmbedCode(config);
    
    const preview: Omit<WidgetPreview, 'id'> = {
      configId,
      previewUrl,
      embedCode,
      lastGenerated: now,
      expiresAt,
    };
    
    // Eliminar previews anteriores para esta configuración
    const oldPreviews = await this.previewsCol.where('configId', '==', configId).get();
    const batch = this.firebase.getFirestore().batch();
    
    oldPreviews.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    // Crear nuevo preview
    const previewRef = this.previewsCol.doc();
    batch.set(previewRef, {
      ...preview,
      lastGenerated: Timestamp.fromDate(now),
      expiresAt: Timestamp.fromDate(expiresAt),
    });
    
    await batch.commit();
    
    return {
      id: previewRef.id,
      ...preview,
    };
  }

  /**
   * Obtener preview por ID
   */
  async getPreview(previewId: string): Promise<WidgetPreview> {
    const previewDoc = await this.previewsCol.doc(previewId).get();
    
    if (!previewDoc.exists) {
      throw new NotFoundException('Preview not found');
    }
    
    const data = previewDoc.data() as any;
    const preview = {
      id: previewDoc.id,
      ...data,
      lastGenerated: data.lastGenerated?.toDate() || data.lastGenerated,
      expiresAt: data.expiresAt?.toDate() || data.expiresAt,
    };
    
    // Verificar si ha expirado
    if (preview.expiresAt < new Date()) {
      throw new NotFoundException('Preview has expired');
    }
    
    return preview;
  }

  /**
   * Obtener assets del widget
   */
  async getAssets(configId: string): Promise<WidgetAssets> {
    // No necesita verificación de usuario ya que es público
    const configDoc = await this.widgetConfigsCol.doc(configId).get();
    
    if (!configDoc.exists) {
      throw new NotFoundException('Widget configuration not found');
    }
    
    return this.widgetAssets.generateAssets(configId);
  }

  /**
   * Obtener configuración pública (sin uid check, para widgets públicos)
   */
  async getPublicConfig(configId: string): Promise<WidgetConfig> {
    const configDoc = await this.widgetConfigsCol.doc(configId).get();
    
    if (!configDoc.exists) {
      throw new NotFoundException('Widget configuration not found');
    }

    const data = configDoc.data() as any;
    
    if (!data.enabled) {
      throw new NotFoundException('Widget is disabled');
    }

    return {
      id: configDoc.id,
      ...data,
      createdAt: data.createdAt?.toDate() || data.createdAt,
      updatedAt: data.updatedAt?.toDate() || data.updatedAt,
    };
  }
}