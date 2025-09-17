import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { CoreModule } from '../core/core.module';
import { AuthGuard } from './guards/auth.guard';
import { Reflector } from '@nestjs/core';

/**
 * Auth Module - Módulo de autenticación y autorización
 * 
 * Responsabilidades:
 * - Verificación de Firebase ID Tokens
 * - Mapeo de custom claims a roles
 * - Tokens de widget para usuarios anónimos
 * - Guards de autorización
 */
@Module({
  imports: [
    FirebaseModule,
    CoreModule,
  ],
  providers: [
    AuthService,
    AuthGuard,
    Reflector,
  ],
  controllers: [AuthController],
  exports: [
    AuthService,
    AuthGuard,
  ],
})
export class AuthModule {}
