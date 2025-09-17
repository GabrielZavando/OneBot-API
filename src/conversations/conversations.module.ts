import { Module } from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { ConversationsController } from './conversations.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { AuthModule } from '../auth/auth.module';

/**
 * Módulo de conversaciones y mensajes
 * Maneja el CRUD y métricas de conversaciones
 */
@Module({
  imports: [FirebaseModule, AuthModule],
  providers: [ConversationsService],
  controllers: [ConversationsController],
  exports: [ConversationsService],
})
export class ConversationsModule {}
