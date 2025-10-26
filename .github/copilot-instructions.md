# OneBot-API — GitHub Copilot Instructions

> AI coding assistant guide for OneBot-API: NestJS 11 chatbot orchestration platform with RAG, multi-LLM support, and embeddable widgets.

## 🏗️ Architecture Overview

**Profile-Based Modular Design**: Configuration is organized into reusable profiles (LLM, Vectorstore, UI) that bots reference. This enables consistent configurations across multiple bots.

```
Bot → references → [LLM Profile + Vectorstore Profile + UI Profile]
                    ↓
ChatService orchestrates → [Knowledge (RAG) + LLM + Conversations + Analytics]
```

### Module Structure

- **CoreModule** (`src/core/`): Global services - `LoggerService` (structured logging), `TransactionService` (Firestore atomicity), `ResilienceService` (circuit breakers/retries), `TokenCounterService`
- **AuthModule** (`src/auth/`): Enhanced multi-token auth system (Firebase, Widget JWT, API Keys) with role-based + ownership guards
- **BotsModule**: Bot CRUD with ownership validation
- **ProfilesModule**: Reusable configurations (LLM/Vectorstore/UI profiles)
- **ChatModule**: Main orchestrator - coordinates all services for message processing
- **KnowledgeModule**: RAG with policy-based decisioning (always/auto/never + gates)
- **LlmModule**: Multi-provider abstraction (OpenAI, Gemini, Anthropic)
- **ConversationsModule**: Message history persistence
- **AnalyticsModule**: Usage metrics and cost tracking
- **UiModule**: Widget generation and embedding

## 🔐 Authentication Patterns

### Multi-Token System

Three token types with unified validation in `EnhancedAuthGuard`:

1. **Firebase ID Tokens**: Standard users - `Authorization: Bearer <firebase-jwt>`
2. **Widget Tokens**: Embedded widgets - `Authorization: Bearer <widget-jwt>` with scopes
3. **API Keys**: Programmatic access - `Authorization: ApiKey <key>` or `X-API-Key: <key>`

### Decorators

```typescript
// Basic auth (any valid token)
@Auth()

// Role-based
@Auth({ roles: [ROLES.Admin] })

// Ownership verification (user must own resource)
@Auth({ ownership: { resourceType: 'bot', paramName: 'botId' } })

// Widget scopes
@Auth({ scopes: [WidgetScope.CHAT_SEND] })

// Combined
@Auth({ 
  roles: [ROLES.Admin, ROLES.Editor],
  ownership: { resourceType: 'bot', paramName: 'botId' }
})

// Convenience decorators
@AdminOnly()
@OwnerOrAdmin('bot', 'botId')
@RequireWidgetScopes([WidgetScope.CHAT_SEND])
```

**User injection**: Use `@GetUser()` decorator to get typed `AuthenticatedUser` (includes `uid`, `type`, `role`, specific properties per token type).

## 📝 DTOs and Validation

**Strict validation** with `class-validator` + `class-transformer`:

- Global `ValidationPipe` in `main.ts` with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`
- Properties not in DTOs are **rejected with 400**
- Use `@Transform()` for sanitization (e.g., `trim()`, boolean coercion)
- UUIDs validated with `@IsUUID('4')` for profiles; Firebase UIDs are strings (don't use `@IsUUID`)
- Swagger decorators (`@ApiProperty`, `@ApiPropertyOptional`) required on all DTO fields

Example pattern from `create-bot.dto.ts`:
```typescript
@IsString()
@MinLength(2)
@MaxLength(100)
@Transform(({ value }) => value?.trim())
name: string;

@IsOptional()
@IsBoolean()
@Transform(({ value }) => {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return false;
})
useVectorstore?: boolean = false;
```

## 🔄 Service Patterns

### Orchestration in ChatService

The `ChatService.processMessage()` method shows the canonical flow:
1. Retrieve bot config with profiles (using `TransactionService` for atomicity)
2. Get/create conversation
3. Save user message
4. **RAG Policy Decision** via `RagPolicyService.shouldUseRag()` - uses gates (min_chars, small_talk, score threshold)
5. Execute RAG if enabled (retrieve documents, build context)
6. Call LLM with system prompt + context + history
7. Save assistant message
8. Track analytics
9. Return response with **detailed metrics breakdown**

### Transaction Pattern

Use `TransactionService` for operations requiring Firestore atomicity:
```typescript
await this.transactionService.executeChatTransaction(uid, {
  conversationId,
  userMessage,
  assistantMessage,
  botId,
  rag: { used: true, documents: [...] },
  metrics: { ... }
});
```

### Logging Pattern

**Structured logging** with `LoggerService`:
```typescript
// Use chatOperation for chat flows
this.logger.chatOperation({
  operation: 'completed',
  requestId: context.requestId, // from LoggingInterceptor
  botId,
  conversationId,
  metrics: { totalTime, ragExecutionTime, llmTime, ...breakdown },
  rag: { usedRag, ragDecisionReason, documentsRetrieved },
  llm: { provider, model, totalTokens }
});

// RAG decisions
this.logger.ragDecision({
  usedRag,
  ragDecisionReason,
  ragGates: { minChars: true, smallTalk: false, minScore: true },
  documentsRetrieved,
  averageScore
});
```

**LoggingInterceptor** auto-generates `requestId` for all HTTP requests and propagates context.

## 🧪 Testing and Development

### Commands
```bash
npm run start:dev    # Development with watch mode
npm run build        # Compile TypeScript
npm test             # Unit tests
npm run test:cov     # Coverage report
npm run lint         # ESLint check
npm run format       # Prettier format
```

### Key Requirements
- **TypeScript strict mode**: `noImplicitAny: true`, `strictNullChecks: true`
- **No `any` types** - use specific interfaces or generics
- **Environment variables**: `GOOGLE_APPLICATION_CREDENTIALS`, `OPENAI_API_KEY`, `WIDGET_JWT_SECRET`
- **Global prefix**: All routes prefixed with `/api/v1` (set in `main.ts`)
- **Swagger**: Available at `/api/v1/docs` with Bearer auth support

## 🎯 Common Tasks

### Adding a New Endpoint

1. Add method to controller with `@Auth()` decorator
2. Create/reuse DTOs with validation decorators
3. Add `@ApiOperation` and `@ApiResponse` Swagger docs
4. Implement service method with structured logging
5. Use `TransactionService` if modifying multiple Firestore documents
6. Return typed interfaces defined in module's `interfaces/` directory

### Creating a New Profile Type

Profiles are reusable configs stored in Firestore. Follow pattern in `ProfilesModule`:
- DTO with `@IsObject()` for config field
- Service with CRUD methods checking ownership
- Controller with `@OwnerOrAdmin()` guards
- Firestore collection: `llm_profiles`, `vectorstore_profiles`, `ui_profiles`

### Extending RAG Logic

RAG decision logic is in `RagPolicyService`:
- Policies: `always`, `auto`, `never` (from `core/constants.ts`)
- Gates: `min_chars`, `small_talk`, `min_score`, `threshold_count`
- Override with `overrides.useRag` in chat request
- Gate configuration stored in `vectorstoreProfile.ragPolicy`

## 🚫 Anti-Patterns to Avoid

- **Don't** use legacy `AuthGuard` - use `@Auth()` decorator with `EnhancedAuthGuard`
- **Don't** bypass `TransactionService` for multi-document writes
- **Don't** use console.log - use `LoggerService` structured methods
- **Don't** create services without registering in module's `providers` and `exports`
- **Don't** forget `@Global()` on CoreModule - it must be globally available
- **Don't** use `@IsUUID()` for Firebase UIDs (they're not UUIDs)

## 📝 Code Documentation Standards

**All functions and methods must include JSDoc comments in Spanish** explaining their purpose:

```typescript
/**
 * Procesa un mensaje de chat y coordina todos los servicios necesarios.
 * Incluye decisión RAG, llamada a LLM, persistencia y analytics.
 * 
 * @param uid - ID del usuario autenticado
 * @param request - Datos del mensaje con botId, conversationId y contenido
 * @returns Respuesta del chat con métricas detalladas
 */
async processMessage(uid: string, request: ChatMessageRequest): Promise<ChatMessageResponse> {
  // implementation
}

/**
 * Valida si un usuario tiene permisos de ownership sobre un recurso.
 * Verifica que el uid del usuario coincida con el ownerId del recurso.
 */
private async checkOwnership(uid: string, resourceId: string): Promise<boolean> {
  // implementation
}
```

- Use Spanish for function/method descriptions
- Keep parameter names and types in English
- Include `@param`, `@returns`, `@throws` when applicable
- Complex logic blocks can have inline comments in Spanish

## 📚 Key Files Reference

- `src/core/constants.ts` - All shared enums/constants (roles, providers, policies)
- `src/core/interfaces/logging.interface.ts` - Structured log types
- `src/auth/interfaces/auth.interface.ts` - Auth types (`AuthConfig`, `AuthenticatedUser`, token types)
- `src/chat/chat.service.ts` - Main orchestration pattern example
- `src/main.ts` - Global pipes, CORS, prefix, Swagger setup
- `AGENTS.md` - Detailed conventions for commit format, CI/CD, security

## 🔧 Environment Setup

Required `.env` variables:
```env
PORT=3000
GOOGLE_APPLICATION_CREDENTIALS=/path/to/firebase-service-account.json
OPENAI_API_KEY=sk-...
WIDGET_JWT_SECRET=your-secret-key
NODE_ENV=development
LOG_LEVEL=info
ENABLE_STRUCTURED_LOGS=true
```

---

**Project maintained by Gabriel Zavando** | Version: NestJS 11 | Last updated: 2025-10-24
