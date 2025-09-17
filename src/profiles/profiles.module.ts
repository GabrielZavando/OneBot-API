import { Module } from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import { ProfilesController } from './profiles.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { CoreModule } from '../core/core.module';
import { AuthModule } from '../auth/auth.module';

/**
 * Profiles Module - Módulo de gestión de perfiles
 * 
 * Responsabilidades:
 * - CRUD de perfiles LLM, Vectorstore y UI
 * - Reutilización y versionado de configuraciones
 * - Gestión de claves cifradas
 * - Control de acceso por ownership
 */
@Module({
  imports: [
    FirebaseModule,
    CoreModule,
    AuthModule,
  ],
  controllers: [ProfilesController],
  providers: [ProfilesService],
  exports: [ProfilesService],
})
export class ProfilesModule {}