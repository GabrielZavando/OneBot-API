import { Module, forwardRef } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthService as EnhancedAuthService } from './auth-enhanced.service';
import { WidgetTokenService } from './services/widget-token.service';
import { AuthController } from './auth.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { CoreModule } from '../core/core.module';
import { AuthGuard } from './guards/auth.guard';
import { EnhancedAuthGuard } from './guards/enhanced-auth.guard';
import { Reflector } from '@nestjs/core';

/**
 * Auth Module - Módulo completo de autenticación y autorización
 * 
 * Responsabilidades:
 * - Verificación de Firebase ID Tokens
 * - Tokens de widget seguros para usuarios anónimos
 * - Validación de API Keys
 * - Mapeo de custom claims a roles
 * - Guards de autorización con múltiples estrategias
 * - Verificación de ownership y scopes granulares
 */
@Module({
  imports: [
    FirebaseModule,
    forwardRef(() => CoreModule),
  ],
  providers: [
    // Servicios de autenticación
    AuthService, // Legacy service (mantener compatibilidad)
    EnhancedAuthService, // New enhanced service
    WidgetTokenService,
    
    // Guards
    AuthGuard, // Legacy guard
    EnhancedAuthGuard, // New enhanced guard
    
    // Utilidades
    Reflector,
  ],
  controllers: [AuthController],
  exports: [
    AuthService,
    EnhancedAuthService,
    WidgetTokenService,
    AuthGuard,
    EnhancedAuthGuard,
  ],
})
export class AuthModule {}
