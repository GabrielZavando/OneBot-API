import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AddMessageDto } from './dto/add-message.dto';
import { Conversation, Message } from './interfaces/conversation.interface';

@Injectable()
export class ConversationsService {
  constructor(private readonly firebase: FirebaseService) {}

  private col() {
    return this.firebase.getFirestore().collection('conversations');
  }

  private messagesCol(conversationId: string) {
    return this.col().doc(conversationId).collection('messages');
  }

  async create(uid: string, dto: CreateConversationDto): Promise<Conversation> {
    const now = Date.now();
    const docRef = await this.col().add({
      uid,
      botId: dto.botId ?? null,
      title: dto.title ?? null,
      metadata: dto.metadata ?? {},
      createdAt: now,
      updatedAt: now,
    });
    const id = docRef.id;
    return { id, uid, botId: dto.botId, title: dto.title, metadata: dto.metadata, createdAt: now, updatedAt: now };
  }

  async addMessage(uid: string, conversationId: string, dto: AddMessageDto): Promise<Message> {
    // Ensure conversation exists and belongs to uid
    const convSnap = await this.col().doc(conversationId).get();
    if (!convSnap.exists) throw new NotFoundException('Conversation not found');
    const conv = convSnap.data() as any;
    if (conv.uid !== uid) throw new NotFoundException('Conversation not found');

    const now = Date.now();
    const msg: Omit<Message, 'id'> = {
      conversationId,
      uid,
      role: dto.role ?? 'user',
      content: dto.content,
      createdAt: now,
      metadata: dto.metadata ?? {},
    };

    const msgRef = await this.messagesCol(conversationId).add(msg);
    await this.col().doc(conversationId).update({ updatedAt: now });

    return { id: msgRef.id, ...msg };
  }

  async listByUid(uid: string, botId?: string, limit = 20): Promise<Conversation[]> {
    let q = this.col().where('uid', '==', uid).orderBy('updatedAt', 'desc').limit(limit);
    if (botId) {
      q = this.col().where('uid', '==', uid).where('botId', '==', botId).orderBy('updatedAt', 'desc').limit(limit);
    }
    const snap = await q.get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
  }

  async history(uid: string, conversationId: string): Promise<Message[]> {
    // Ensure ownership
    const convSnap = await this.col().doc(conversationId).get();
    if (!convSnap.exists) throw new NotFoundException('Conversation not found');
    const conv = convSnap.data() as any;
    if (conv.uid !== uid) throw new NotFoundException('Conversation not found');

    const snap = await this.messagesCol(conversationId).orderBy('createdAt', 'asc').get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
  }
}
