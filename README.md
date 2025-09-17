# OneBot-API 🤖<p align="center">

  <img src="https://nestjs.com/img/logo-small.svg" width="90" alt="Nest Logo" />

<p align="center"></p>

  <img src="https://nestjs.com/img/logo-small.svg" width="90" alt="Nest Logo" />

</p># NestAuth API



**API modular NestJS para chatbots inteligentes con soporte RAG, múltiples proveedores LLM y widgets embebidos.**API NestJS para autenticación con Firebase y gestión de usuarios/roles, con base para módulos de chatbots, canales, conocimiento, LLM y analítica.



## 🚀 Características Principales## Índice



- **🧠 Múltiples Proveedores LLM**: OpenAI GPT-4, Google Gemini, Anthropic Claude- Qué incluye

- **📚 RAG (Retrieval Augmented Generation)**: Sistema de conocimiento con vectorstore- Requisitos

- **🎨 Widgets Embebidos**: Componentes personalizables para sitios web- Configuración (Firebase y entorno)

- **👥 Sistema de Usuarios**: Autenticación Firebase con roles y permisos- Ejecución

- **📊 Analytics**: Métricas y reportes de uso- Documentación API (Swagger)

- **🔄 Streaming**: Respuestas en tiempo real- Autenticación y roles

- **📁 Gestión de Archivos**: Upload de documentos y avatares- Endpoints principales

- **🏗️ Arquitectura Modular**: Perfiles reutilizables para configuraciones- Validación y errores

- Notas de desarrollo

## 📋 Índice

## Qué incluye

- [Arquitectura](#-arquitectura)

- [Instalación](#-instalación)- NestJS v11 (TypeScript) con CORS y ValidationPipe global.

- [Configuración](#-configuración)- Firebase Admin SDK (Auth + Firestore).

- [Módulos Principales](#-módulos-principales)- Guards y decorador `@Auth` con roles/ownership.

- [API Endpoints](#-api-endpoints)- Prefijo global de rutas: `/api/v1`.

- [Ejemplos de Uso](#-ejemplos-de-uso)- Swagger UI en `/api/v1/docs`.

- [Desarrollo](#-desarrollo)- Filtro global de excepciones y logging básico de requests.



## 🏗️ Arquitectura## Requisitos



### Arquitectura Modular por Perfiles- Node.js 18+ recomendado.

- Credenciales de Firebase Admin (service account) o ADC configurado.

OneBot-API utiliza una arquitectura modular donde las configuraciones se organizan en perfiles reutilizables:

## Configuración

```

┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐Variables típicas en `.env`:

│   LLM Profiles  │    │ Vectorstore      │    │   UI Profiles   │

│                 │    │ Profiles         │    │                 │```bash

│ • OpenAI        │    │                  │    │ • Themes        │PORT=3000

│ • Gemini        │    │ • RAG Config     │    │ • Positions     │# Opción 1: ruta a Service Account JSON (local)

│ • Anthropic     │    │ • Embedding      │    │ • Behaviors     │GOOGLE_APPLICATION_CREDENTIALS=/ruta/absoluta/al/service-account.json

└─────────────────┘    └──────────────────┘    └─────────────────┘```

         ▲                       ▲                       ▲

         │                       │                       │Notas:

         └───────────────────────┼───────────────────────┘- No subas tus credenciales al repositorio.

                                 │- También puedes usar Application Default Credentials (ADC) si corres en GCP o tienes `gcloud auth application-default login` local.

                    ┌─────────────▼─────────────┐

                    │         BOTS             │## Ejecución

                    │                          │

                    │ • Referencias perfiles   │```bash

                    │ • Lógica de negocio     │# Instalar dependencias

                    │ • System prompts        │npm install

                    └──────────────────────────┘

```# Desarrollo

npm run start:dev

### Flujo de Procesamiento de Chat

# Producción (build + run)

```npm run build && npm run start:prod

Usuario → ChatController → ChatService → [ Bot + Profiles + Knowledge + LLM + Conversations + Analytics ]```

```

Base URL: `http://localhost:3000/api/v1`

## 🛠️ Instalación

## Documentación API (Swagger)

### Requisitos

- UI: `http://localhost:3000/api/v1/docs`

- Node.js 18+- Usa el botón “Authorize” con `Bearer <idToken>` para probar rutas protegidas.

- Firebase Project con Auth y Firestore habilitados

- Claves API de proveedores LLM (OpenAI, Google, Anthropic)## Autenticación y roles



### Setup- Flujo típico: el frontend obtiene un `idToken` de Firebase y lo envía en `Authorization: Bearer <idToken>`.

- Decorador `@Auth({ roles?: Role[], ownership?: string })` en controladores para proteger rutas:

```bash  - `roles`: lista de roles permitidos.

# Clonar repositorio  - `ownership`: nombre del parámetro de ruta que debe coincidir con `user.uid` (p. ej., `'id'`).

git clone https://github.com/GabrielZavando/OneBot-API.git

cd OneBot-APIRoles definidos (`src/common/constants.ts`):



# Instalar dependencias- `user_rol`

npm install- `edit_rol`

- `admin_rol`

# Configurar variables de entorno

cp .env.example .env## Endpoints principales (resumen)

# Editar .env con tus credenciales

- Auth

# Ejecutar en desarrollo  - `POST /api/v1/auth/register` → Requiere Bearer token; sincroniza usuario en Firestore.

npm run start:dev  - `POST /api/v1/auth/verify` → Body `{ token, displayName? }`; verifica y sincroniza.

```- Users (Firestore `users`)

  - `POST /api/v1/users` → `@Auth({ roles: ['admin_rol'] })`

## ⚙️ Configuración  - `GET /api/v1/users/:id` → `@Auth({ roles: ['admin_rol','edit_rol'] })`

  - `PATCH /api/v1/users/:id` → `@Auth({ roles: ['admin_rol'], ownership: 'id' })`

### Variables de Entorno  - `DELETE /api/v1/users/:id` → `@Auth({ roles: ['admin_rol'] })`

- Analytics

```bash  - `GET /api/v1/analytics/metrics` → `@Auth({ roles: ['admin_rol'] })`

# Puerto de la aplicación

PORT=3000## Validación y errores



# Firebase- ValidationPipe global: `{ whitelist: true, forbidNonWhitelisted: true, transform: true }`.

GOOGLE_APPLICATION_CREDENTIALS=/path/to/firebase-service-account.json  - Se eliminan propiedades no declaradas y se rechazan (400) si llegan campos no permitidos.

- Filtro global de excepciones devuelve JSON estándar, por ejemplo:

# API Keys de LLM

OPENAI_API_KEY=sk-...```json

GOOGLE_API_KEY=...{

ANTHROPIC_API_KEY=...  "statusCode": 400,

  "path": "/api/v1/users",

# Configuración de base de datos  "timestamp": "2025-08-20T12:00:00.000Z",

NODE_ENV=development  "message": "...detalle del error..."

LOG_LEVEL=log}

``````



### Firebase Setup## Notas de desarrollo



1. Crear proyecto en [Firebase Console](https://console.firebase.google.com)- CORS está habilitado; por defecto permite `http://localhost:4200`.

2. Habilitar Authentication y Firestore- Swagger y prefijo global están configurados en `src/main.ts`.

3. Generar Service Account Key- Para extender seguridad, usa `@Auth` en nuevos endpoints y los roles de `src/common/constants.ts`.

4. Configurar reglas de seguridad de Firestore

## 🔧 Módulos Principales

### 1. CoreModule
**Servicios transversales y utilidades**
- LoggerService: Sistema de logging centralizado
- TokenCounterService: Conteo de tokens por proveedor
- Configuración global y constantes

### 2. AuthModule
**Autenticación y autorización**
- Verificación de Firebase ID Tokens
- Sistema de roles: `user_rol`, `edit_rol`, `admin_rol`
- AuthGuard y decorador `@Auth`
- Control de ownership de recursos

### 3. BotsModule
**Gestión de chatbots**
- CRUD de bots con referencias a perfiles
- Validación de configuraciones
- Control de acceso por ownership

### 4. ProfilesModule
**Configuraciones reutilizables**
- **LLM Profiles**: Configuraciones de proveedores IA
- **Vectorstore Profiles**: Configuraciones RAG y embeddings
- **UI Profiles**: Temas y comportamientos de widgets

### 5. LlmModule
**Proveedores de Large Language Models**
- OpenAI (GPT-4, GPT-3.5)
- Google Gemini (gemini-pro, gemini-pro-vision)
- Anthropic Claude (claude-3, claude-instant)
- Soporte para streaming y function calling

### 6. KnowledgeModule
**Sistema RAG completo**
- Políticas de decisión RAG
- Retrieval de documentos
- Context building
- Integración con vectorstore

### 7. ConversationsModule
**Persistencia de conversaciones**
- Historial de mensajes
- Métricas por conversación
- Tracking de costos y tokens

### 8. ChatModule ⭐
**Orquestador principal de chat**
- Procesamiento completo de mensajes
- Integración de todos los módulos
- API unificada para frontend

### 9. UiModule
**Widgets y assets**
- Generación de código embebido
- Configuración de temas
- Preview de widgets

### 10. AnalyticsModule
**Métricas y reportes**
- Tracking de eventos
- Agregación de métricas
- Alertas y notificaciones

### 11. FirebaseModule
**Integración con Firebase**
- Admin SDK configuration
- Firestore helpers
- Storage management

## 🛣️ API Endpoints

### Base URL
```
http://localhost:3000/api/v1
```

### Autenticación
```bash
# Verificar token Firebase
POST /auth/verify
```

### Chat (Orquestador Principal)
```bash
# Procesar mensaje completo
POST /chat/message

# Obtener historial
GET /chat/conversation/:conversationId/history

# Crear conversación
POST /chat/conversation
```

### Bots
```bash
POST   /bots                    # Crear bot
GET    /bots                    # Listar bots
GET    /bots/:id                # Obtener bot
GET    /bots/:id/orchestration  # Bot con perfiles incluidos
PATCH  /bots/:id                # Actualizar bot
DELETE /bots/:id                # Eliminar bot
```

### Perfiles
```bash
# LLM Profiles
POST   /profiles/llm            # Crear perfil LLM
GET    /profiles/llm            # Listar perfiles LLM
GET    /profiles/llm/:id        # Obtener perfil
PATCH  /profiles/llm/:id        # Actualizar perfil
DELETE /profiles/llm/:id        # Eliminar perfil

# Vectorstore Profiles
POST   /profiles/vectorstore    # Crear perfil vectorstore
GET    /profiles/vectorstore    # Listar perfiles
GET    /profiles/vectorstore/:id # Obtener perfil
PATCH  /profiles/vectorstore/:id # Actualizar perfil
DELETE /profiles/vectorstore/:id # Eliminar perfil

# UI Profiles
POST   /profiles/ui             # Crear perfil UI
GET    /profiles/ui             # Listar perfiles
GET    /profiles/ui/:id         # Obtener perfil
PATCH  /profiles/ui/:id         # Actualizar perfil
DELETE /profiles/ui/:id         # Eliminar perfil
```

### Knowledge (RAG)
```bash
POST /knowledge/query           # Consulta RAG
POST /knowledge/search          # Búsqueda en vectorstore
POST /knowledge/ingest          # Ingestar documentos
```

### LLM
```bash
POST /llm/generate              # Generación directa de texto
```

### Conversaciones
```bash
POST   /conversations           # Crear conversación
GET    /conversations           # Listar conversaciones
GET    /conversations/:id       # Obtener conversación
POST   /conversations/:id/messages # Enviar mensaje
GET    /conversations/:id/messages # Obtener mensajes
PUT    /conversations/:id       # Actualizar conversación
DELETE /conversations/:id       # Eliminar conversación
```

### Widgets/UI
```bash
POST /ui/widgets                # Crear widget
GET  /ui/widgets                # Listar widgets
GET  /ui/widgets/:id            # Obtener widget
PUT  /ui/widgets/:id            # Actualizar widget
GET  /ui/widgets/:id/preview    # Preview del widget
GET  /ui/widgets/:id/embed      # Código embebido
```

### Analytics
```bash
POST /analytics/events          # Registrar evento
GET  /analytics/events          # Obtener eventos
GET  /analytics/metrics/daily   # Métricas diarias
GET  /analytics/metrics/monthly # Métricas mensuales
GET  /analytics/summary         # Resumen general
```

## 💡 Ejemplos de Uso

### 1. Crear Bot con Perfil OpenAI

```json
// POST /profiles/llm
{
  "name": "GPT-4 Profile",
  "provider": "openai",
  "config": {
    "model": "gpt-4o",
    "temperature": 0.7,
    "maxTokens": 1024,
    "stream": true
  }
}

// POST /bots
{
  "name": "Asistente Técnico",
  "systemPrompt": "Eres un asistente técnico especializado.",
  "llmProfileId": "profile-id-generado",
  "uiProfileId": "ui-profile-id"
}
```

### 2. Enviar Mensaje de Chat

```json
// POST /chat/message
{
  "botId": "bot-id",
  "message": "¿Cómo configuro el widget?",
  "conversationId": "conv-id-opcional"
}
```

**Respuesta:**
```json
{
  "conversationId": "conv-123",
  "userMessageId": "msg-user-456",
  "assistantMessageId": "msg-assistant-789",
  "response": "Para configurar el widget...",
  "usedRag": true,
  "metrics": {
    "totalTime": 1500,
    "ragTime": 300,
    "llmTime": 800,
    "tokenUsage": {
      "promptTokens": 150,
      "completionTokens": 200,
      "totalTokens": 350
    },
    "estimatedCost": 0.002
  }
}
```

### 3. Chat con Streaming

```javascript
// Frontend con EventSource
const eventSource = new EventSource(`/api/v1/chat/stream`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

eventSource.onmessage = function(event) {
  const chunk = JSON.parse(event.data);
  console.log('Chunk recibido:', chunk.delta);
  
  if (chunk.done) {
    console.log('Streaming completado');
    eventSource.close();
  }
};
```

### 4. Widget Embebido

```html
<!-- Código generado automáticamente -->
<div id="onebot-widget-container"></div>
<script>
  (function() {
    const script = document.createElement('script');
    script.src = 'https://your-domain.com/api/v1/ui/script/bot-id';
    script.async = true;
    document.head.appendChild(script);
  })();
</script>
```

## 🧪 Desarrollo

### Estructura de Archivos

```
src/
├── app.module.ts              # Módulo principal
├── main.ts                    # Punto de entrada
├── core/                      # Servicios transversales
│   ├── core.module.ts
│   ├── constants.ts
│   └── utils/
├── auth/                      # Autenticación
├── bots/                      # Gestión de bots
├── profiles/                  # Perfiles reutilizables
├── llm/                       # Proveedores LLM
├── knowledge/                 # Sistema RAG
├── conversations/             # Persistencia
├── chat/                      # Orquestador principal
├── ui/                        # Widgets
├── analytics/                 # Métricas
└── firebase/                  # Integración Firebase
```

### Scripts Disponibles

```bash
# Desarrollo
npm run start:dev

# Compilación
npm run build

# Producción
npm run start:prod

# Tests
npm run test
npm run test:e2e

# Linting
npm run lint
npm run lint:fix
```

### Testing

```bash
# Ejecutar tests unitarios
npm test

# Tests con coverage
npm run test:cov

# Tests e2e
npm run test:e2e
```

### Documentación API

Swagger UI disponible en: `http://localhost:3000/api/v1/docs`

## 🔐 Seguridad

- **Autenticación**: Firebase ID Tokens
- **Autorización**: Sistema de roles y ownership
- **Validación**: DTOs con class-validator
- **Rate Limiting**: Configurado por endpoint
- **CORS**: Configurado para dominios permitidos
- **Sanitización**: Limpieza automática de inputs

## 📊 Monitoreo

### Métricas Disponibles

- Tiempo de respuesta por endpoint
- Uso de tokens y costos por proveedor LLM
- Tasa de éxito/error de peticiones
- Uso de RAG y efectividad
- Métricas de usuarios activos

### Logging

- Logs estructurados con niveles configurables
- Tracking de requests y responses
- Métricas de performance por módulo
- Alertas automáticas para errores críticos

## 🚀 Roadmap

### ✅ Implementado
- Arquitectura modular completa
- Múltiples proveedores LLM
- Sistema RAG básico
- Widgets embebidos
- Sistema de autenticación
- API REST completa

### 🔄 En Desarrollo
- Streaming optimizado
- RAG avanzado con múltiples fuentes
- Dashboard de analytics
- Sistema de webhooks

### 📋 Planificado
- Integración con más proveedores LLM
- Multi-tenancy
- API GraphQL
- SDK para JavaScript/Python
- Templates de bots predefinidos

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver [LICENSE](LICENSE) para más detalles.

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📞 Soporte

- **Issues**: [GitHub Issues](https://github.com/GabrielZavando/OneBot-API/issues)
- **Documentación**: [API Documentation](http://localhost:3000/api/v1/docs)
- **Email**: soporte@onebot.ai

---

<p align="center">
  Desarrollado con ❤️ por el equipo de OneBot
</p>