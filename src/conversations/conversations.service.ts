import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { CreateConversationDto, SendMessageDto, UpdateConversationDto } from './dto/conversation.dto';
import { Conversation, Message, ConversationMetrics } from './interfaces/conversation.interface';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';

/**
 * Service para manejo de conversaciones y mensajes
 * Incluye métricas y tracking de uso
 */
@Injectable()
export class ConversationsService {
  constructor(
    private readonly firebase: FirebaseService,
  ) {}

  private get conversationsCol() {
    return this.firebase.getFirestore().collection('conversations');
  }

  private messagesCol(conversationId: string) {
    return this.conversationsCol.doc(conversationId).collection('messages');
  }

  /**
   * Crear nueva conversación
   */
  async create(uid: string, dto: CreateConversationDto): Promise<Conversation> {
    const now = new Date();
    const conversation: Omit<Conversation, 'id'> = {
      uid,
      botId: dto.botId,
      title: dto.title,
      metadata: dto.metadata || {},
      metrics: {
        messageCount: 0,
        totalTokens: 0,
        totalCost: 0,
        lastActivity: now,
      },
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await this.conversationsCol.add({
      ...conversation,
      createdAt: Timestamp.fromDate(now),
      updatedAt: Timestamp.fromDate(now),
      'metrics.lastActivity': Timestamp.fromDate(now),
    });

    return {
      id: docRef.id,
      ...conversation,
    };
  }

  /**
   * Enviar mensaje en conversación
   */
  async sendMessage(uid: string, conversationId: string, dto: SendMessageDto): Promise<Message> {
    // Verificar que la conversación existe y pertenece al usuario
    const convDoc = await this.conversationsCol.doc(conversationId).get();
    if (!convDoc.exists) {
      throw new NotFoundException('Conversation not found');
    }

    const conversation = convDoc.data() as any;
    if (conversation.uid !== uid) {
      throw new NotFoundException('Conversation not found');
    }

    const now = new Date();
    const message: Omit<Message, 'id'> = {
      conversationId,
      uid,
      role: dto.role,
      content: dto.content,
      ragMetadata: dto.ragMetadata,
      llmMetadata: dto.llmMetadata,
      tokenUsage: dto.tokenUsage,
      cost: dto.cost || 0,
      createdAt: now,
      metadata: dto.metadata || {},
    };

    // Agregar mensaje
    const msgRef = await this.messagesCol(conversationId).add({
      ...message,
      createdAt: Timestamp.fromDate(now),
    });

    // Actualizar métricas de conversación
    const updateData: any = {
      updatedAt: Timestamp.fromDate(now),
      'metrics.messageCount': FieldValue.increment(1),
      'metrics.lastActivity': Timestamp.fromDate(now),
    };

    if (message.tokenUsage) {
      updateData['metrics.totalTokens'] = FieldValue.increment(
        message.tokenUsage.promptTokens + message.tokenUsage.completionTokens
      );
    }

    if (message.cost && message.cost > 0) {
      updateData['metrics.totalCost'] = FieldValue.increment(message.cost);
    }

    await this.conversationsCol.doc(conversationId).update(updateData);

    return {
      id: msgRef.id,
      ...message,
    };
  }

  /**
   * Actualizar conversación
   */
  async update(uid: string, conversationId: string, dto: UpdateConversationDto): Promise<Conversation> {
    const convDoc = await this.conversationsCol.doc(conversationId).get();
    if (!convDoc.exists) {
      throw new NotFoundException('Conversation not found');
    }

    const conversation = convDoc.data() as any;
    if (conversation.uid !== uid) {
      throw new NotFoundException('Conversation not found');
    }

    const updateData: any = {
      updatedAt: Timestamp.fromDate(new Date()),
    };

    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.metadata !== undefined) updateData.metadata = dto.metadata;

    await this.conversationsCol.doc(conversationId).update(updateData);

    return this.findById(uid, conversationId);
  }

  /**
   * Obtener conversación por ID
   */
  async findById(uid: string, conversationId: string): Promise<Conversation> {
    const convDoc = await this.conversationsCol.doc(conversationId).get();
    if (!convDoc.exists) {
      throw new NotFoundException('Conversation not found');
    }

    const data = convDoc.data() as any;
    if (data.uid !== uid) {
      throw new NotFoundException('Conversation not found');
    }

    return {
      id: convDoc.id,
      ...data,
      createdAt: data.createdAt?.toDate() || data.createdAt,
      updatedAt: data.updatedAt?.toDate() || data.updatedAt,
      metrics: {
        ...data.metrics,
        lastActivity: data.metrics?.lastActivity?.toDate() || data.metrics?.lastActivity,
      },
    };
  }

  /**
   * Listar conversaciones del usuario
   */
  async findByUser(uid: string, botId?: string, limit = 20): Promise<Conversation[]> {
    let query = this.conversationsCol
      .where('uid', '==', uid)
      .orderBy('updatedAt', 'desc')
      .limit(limit);

    if (botId) {
      query = this.conversationsCol
        .where('uid', '==', uid)
        .where('botId', '==', botId)
        .orderBy('updatedAt', 'desc')
        .limit(limit);
    }

    const snapshot = await query.get();
    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || data.createdAt,
        updatedAt: data.updatedAt?.toDate() || data.updatedAt,
        metrics: {
          ...data.metrics,
          lastActivity: data.metrics?.lastActivity?.toDate() || data.metrics?.lastActivity,
        },
      };
    });
  }

  /**
   * Obtener historial de mensajes
   */
  async getHistory(uid: string, conversationId: string, limit = 50): Promise<Message[]> {
    // Verificar acceso
    await this.findById(uid, conversationId);

    const snapshot = await this.messagesCol(conversationId)
      .orderBy('createdAt', 'asc')
      .limit(limit)
      .get();

    return snapshot.docs.map(doc => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || data.createdAt,
      };
    });
  }

  /**
   * Eliminar conversación
   */
  async delete(uid: string, conversationId: string): Promise<void> {
    // Verificar acceso
    await this.findById(uid, conversationId);

    // Eliminar mensajes en lotes (Firestore limitation)
    const batch = this.firebase.getFirestore().batch();
    const messagesSnapshot = await this.messagesCol(conversationId).get();
    
    messagesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    // Eliminar conversación
    batch.delete(this.conversationsCol.doc(conversationId));
    
    await batch.commit();
  }

  /**
   * Obtener métricas de conversación
   */
  async getMetrics(uid: string, conversationId: string): Promise<ConversationMetrics> {
    const conversation = await this.findById(uid, conversationId);
    return conversation.metrics;
  }

  /**
   * Calcular métricas agregadas para un usuario
   */
  async getUserMetrics(uid: string, botId?: string): Promise<{
    totalConversations: number;
    totalMessages: number;
    totalTokens: number;
    totalCost: number;
  }> {
    let query = this.conversationsCol.where('uid', '==', uid);
    
    if (botId) {
      query = query.where('botId', '==', botId);
    }

    const snapshot = await query.get();
    
    let totalMessages = 0;
    let totalTokens = 0;
    let totalCost = 0;

    snapshot.docs.forEach(doc => {
      const data = doc.data() as any;
      const metrics = data.metrics || {};
      totalMessages += metrics.messageCount || 0;
      totalTokens += metrics.totalTokens || 0;
      totalCost += metrics.totalCost || 0;
    });

    return {
      totalConversations: snapshot.size,
      totalMessages,
      totalTokens,
      totalCost,
    };
  }
}
