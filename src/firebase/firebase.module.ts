import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseService } from './firebase.service';

/**
 * Firebase Module - Módulo global para Firebase Admin SDK
 * 
 * Centraliza:
 * - Inicialización única de Firebase Admin SDK
 * - Configuración de Firestore, Storage, Auth
 * - Helpers para batch operations y transacciones
 * - Evita inicializaciones duplicadas en toda la app
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [FirebaseService],
  exports: [FirebaseService],
})
export class FirebaseModule {}
