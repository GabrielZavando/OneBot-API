# Sistema de Auth Guards Mejorado - OneBot API

## Resumen de Implementación

Se ha implementado un sistema completo de autenticación y autorización que soporta múltiples tipos de token y validaciones granulares.

## 🔑 Tipos de Token Soportados

### 1. Firebase ID Tokens
- **Uso**: Usuarios registrados de la aplicación
- **Formato**: JWT estándar de Firebase
- **Headers**: `Authorization: Bearer <firebase-jwt>`
- **Validación**: Verificación con Firebase Admin SDK

### 2. Widget Tokens
- **Uso**: Widgets embebidos en sitios web
- **Formato**: JWT firmado personalizado
- **Headers**: `Authorization: Bearer <widget-jwt>` o query `?token=<widget-jwt>`
- **Validación**: Verificación con clave secreta personalizada
- **Scopes**: Permisos limitados (chat, historial, etc.)

### 3. API Keys
- **Uso**: Integraciones programáticas
- **Formato**: `ak_` prefix + identificador
- **Headers**: `Authorization: ApiKey <api-key>` o `X-API-Key: <api-key>`
- **Validación**: Verificación en base de datos (por implementar)

## 🛡️ Componentes Principales

### AuthService Enhanced (`auth-enhanced.service.ts`)
```typescript
// Validación unificada de todos los tipos de token
const user = await authService.validateToken(token);

// Verificación de ownership
const hasAccess = await authService.verifyOwnership(user, 'bot', botId);

// Verificación de roles
const hasRole = authService.hasRole(user, ROLES.Admin);
```

### Widget Token Service (`widget-token.service.ts`)
```typescript
// Generar token para widget
const token = await widgetTokenService.generateWidgetToken(botId, {
  scopes: [WidgetScope.CHAT_SEND, WidgetScope.CHAT_HISTORY],
  origin: 'https://example.com',
  expiresIn: '24h'
});

// Verificar scopes
const hasScope = widgetTokenService.hasScope(user, WidgetScope.CHAT_SEND);
```

### Enhanced Auth Guard (`enhanced-auth.guard.ts`)
- Detecta automáticamente el tipo de token
- Aplica validaciones según configuración del endpoint
- Inyecta usuario tipado en el request
- Soporte para validaciones personalizadas

## 🎯 Decoradores de Autenticación

### Decorador Principal `@Auth()`
```typescript
// Autenticación básica
@Auth()

// Requiere rol específico
@Auth({ roles: [ROLES.Admin] })

// Verificar ownership
@Auth({ ownership: { resourceType: 'bot', paramName: 'botId' } })

// Para widgets con scopes
@Auth({ scopes: [WidgetScope.CHAT_SEND] })

// Configuración avanzada
@Auth({
  roles: [ROLES.Admin, ROLES.Editor],
  ownership: { resourceType: 'bot', paramName: 'botId' },
  custom: {
    checkRateLimit: true,
    checkOrigin: true,
    checkBotActive: true
  }
})
```

### Decoradores de Conveniencia
```typescript
@Authenticated()              // Solo requiere autenticación
@AdminOnly()                  // Solo administradores
@EditorOrAdmin()             // Editor o admin
@OwnershipRequired('bot')    // Verificar ownership
@RequireWidgetScopes([...])  // Scopes para widgets
@OwnerOrAdmin('bot')         // Owner o admin
```

### Decorador `@GetUser()`
```typescript
@Get('profile')
getProfile(@GetUser() user: User) {
  // Usuario completo tipado
}

@Get('uid')
getUid(@GetUserId() uid: string) {
  // Solo UID
}

@Get('type')
getUserType(@GetUserType() type: TokenType) {
  // Solo tipo de usuario
}
```

## 📋 Interfaces de Usuario

### Tipos de Usuario
```typescript
// Usuario base
interface AuthenticatedUser {
  uid: string;
  type: TokenType;
  role: Role;
  metadata?: Record<string, any>;
}

// Usuario Firebase
interface FirebaseUser extends AuthenticatedUser {
  email?: string;
  emailVerified: boolean;
  displayName?: string;
  // ... metadata con info adicional
}

// Usuario Widget
interface WidgetUser extends AuthenticatedUser {
  botId: string;
  sessionId: string;
  scopes: WidgetScope[];
  expiresAt: Date;
  origin?: string;
}

// Usuario API Key
interface ApiKeyUser extends AuthenticatedUser {
  keyId: string;
  name: string;
  apiScopes: string[];
  rateLimit?: RateLimitConfig;
}
```

### Configuración de Autorización
```typescript
interface AuthConfig {
  roles?: Role[];                    // Roles requeridos
  scopes?: WidgetScope[];           // Scopes para widgets
  ownership?: {                     // Verificación de ownership
    resourceType: string;
    paramName?: string;
  };
  allowAnonymous?: boolean;         // Permitir usuarios anónimos
  requireEmailVerified?: boolean;   // Requerir email verificado
  custom?: {                        // Validaciones personalizadas
    checkRateLimit?: boolean;
    checkOrigin?: boolean;
    checkBotActive?: boolean;
  };
}
```

## 🚀 Ejemplos de Uso

### Endpoint Público (Todos los usuarios)
```typescript
@Get('public-bots')
@Authenticated()
async getPublicBots(@GetUser() user: User) {
  // Cualquier usuario autenticado puede acceder
}
```

### Endpoint con Ownership
```typescript
@Get(':botId')
@OwnerOrAdmin('bot', 'botId')
async getBotById(@Param('botId') botId: string) {
  // Solo el dueño del bot o un admin pueden acceder
}
```

### Endpoint para Widgets
```typescript
@Post(':botId/chat')
@RequireWidgetScopes([WidgetScope.CHAT_SEND])
async sendMessage(@Param('botId') botId: string, @GetUser() user: WidgetUser) {
  // Solo widgets con scope CHAT_SEND pueden enviar mensajes
}
```

### Endpoint Híbrido
```typescript
@Get(':botId/conversations')
@Auth({
  roles: [ROLES.User],              // Firebase users necesitan rol User
  scopes: [WidgetScope.CHAT_HISTORY], // Widgets necesitan scope history
  ownership: { resourceType: 'bot', paramName: 'botId' }
})
async getConversations(@GetUser() user: User) {
  if (user.type === TokenType.WIDGET) {
    // Comportamiento para widgets
  } else {
    // Comportamiento para usuarios Firebase/API
  }
}
```

## 🔧 Configuración Requerida

### Variables de Entorno
```env
# Para tokens de widget
WIDGET_JWT_SECRET=your-secret-key-here

# Firebase (ya existente)
FIREBASE_PROJECT_ID=your-project-id
```

### Archivo de Configuración
```typescript
// En app.module.ts
@Module({
  imports: [
    AuthModule, // Incluye todos los servicios y guards
    // ... otros módulos
  ],
})
export class AppModule {}
```

## 🎭 Migración desde Sistema Anterior

### Compatibilidad
- El `AuthService` original se mantiene para compatibilidad
- Los endpoints existentes siguen funcionando sin cambios
- Se puede migrar gradualmente endpoint por endpoint

### Migración de Guards
```typescript
// Antes
@UseGuards(AuthGuard)
@Roles([ROLES.Admin])

// Después
@AdminOnly()
// o
@Auth({ roles: [ROLES.Admin] })
```

## 🚦 Estado de Implementación

### ✅ Completado
- [x] Interfaces de usuario tipadas
- [x] Widget Token Service con JWT seguro
- [x] Enhanced Auth Service con validación unificada
- [x] Enhanced Auth Guard con validaciones granulares
- [x] Decoradores de conveniencia
- [x] Decorador @GetUser para inyección de usuario
- [x] Soporte para múltiples tipos de token
- [x] Verificación de ownership de recursos
- [x] Sistema de scopes para widgets

### 🔄 Por Implementar
- [ ] Validación real de API Keys desde base de datos
- [ ] Sistema de rate limiting para API Keys
- [ ] Blacklist de tokens invalidados
- [ ] Cache de verificaciones de ownership
- [ ] Métricas de autenticación y autorización
- [ ] Tests unitarios y de integración

### 📊 Aplicación en Controladores
- [ ] Aplicar guards en BotsController
- [ ] Aplicar guards en ChatController
- [ ] Aplicar guards en ConversationsController
- [ ] Aplicar guards en ProfilesController
- [ ] Aplicar guards en AnalyticsController

## 📖 Documentación API

Los endpoints ahora soportan múltiples esquemas de seguridad en Swagger:
- `firebase-token`: Para usuarios registrados
- `widget-token`: Para widgets embebidos
- `api-key`: Para integraciones programáticas

Cada endpoint documenta claramente qué tipos de autenticación acepta y qué permisos requiere.