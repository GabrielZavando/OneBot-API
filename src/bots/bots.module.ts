import { Module } from '@nestjs/common';
import { BotsService } from './bots.service';
import { BotsController } from './bots.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { CoreModule } from '../core/core.module';
import { AuthModule } from '../auth/auth.module';

/**
 * Bots Module - Módulo de gestión de bots
 * 
 * Responsabilidades:
 * - CRUD de bots (identidad, configuración)
 * - Referencias a perfiles (LLM, Vectorstore, UI)
 * - Orquestación básica
 * - Control de acceso por ownership
 */
@Module({
  imports: [
    FirebaseModule,
    CoreModule,
    AuthModule,
  ],
  controllers: [BotsController],
  providers: [BotsService],
  exports: [BotsService],
})
export class BotsModule {}