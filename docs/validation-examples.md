# Ejemplos de Validación DTOs

Este documento muestra ejemplos de validación para los DTOs mejorados del sistema.

## 🤖 Bot DTOs

### CreateBotDto

#### ✅ Ejemplo Válido
```json
{
  "name": "Mi Bot Asistente",
  "description": "Un bot para ayudar con preguntas frecuentes",
  "ownerId": "123e4567-e89b-12d3-a456-426614174000",
  "llmProfileId": "987e6543-e21b-34c5-a678-426614174999",
  "useVectorstore": true,
  "isActive": true,
  "settings": {
    "welcomeMessage": "¡Hola! ¿Cómo puedo ayudarte?",
    "maxConversationLength": 50
  }
}
```

#### ❌ Errores Comunes
```json
{
  "name": "A",                           // Error: Mínimo 2 caracteres
  "ownerId": "invalid-uuid",             // Error: Debe ser UUID válido
  "useVectorstore": "maybe",             // Error: Debe ser boolean
  "invalidField": "not allowed"          // Error: Propiedad no permitida
}
```

### UpdateBotDto

#### ✅ Ejemplo Válido (Actualización Parcial)
```json
{
  "name": "Bot Actualizado",
  "description": "Nueva descripción",
  "isActive": false
}
```

## 🧠 LLM Profile DTOs

### CreateLlmProfileDto

#### ✅ Ejemplo Válido
```json
{
  "name": "OpenAI GPT-4",
  "description": "Perfil para GPT-4 con configuración optimizada",
  "provider": "openai",
  "model": "gpt-4",
  "apiKey": "sk-1234567890abcdef...",
  "config": {
    "maxTokens": 4096,
    "temperature": 0.7,
    "topP": 1,
    "presencePenalty": 0,
    "frequencyPenalty": 0,
    "systemPrompt": "Eres un asistente útil y amigable."
  },
  "isActive": true
}
```

#### ❌ Errores Comunes
```json
{
  "name": "",                            // Error: Nombre requerido
  "provider": "invalid",                 // Error: Debe ser openai, anthropic, google o gemini
  "model": "",                           // Error: Modelo no puede estar vacío
  "config": {
    "temperature": 3,                    // Error: Temperature máximo 2
    "maxTokens": -1                      // Error: Debe ser positivo
  }
}
```

## 🎨 UI Profile DTOs

### CreateUiProfileDto

#### ✅ Ejemplo Válido
```json
{
  "name": "Tema Azul Corporativo",
  "description": "Tema personalizado para empresa",
  "config": {
    "theme": "light",
    "primaryColor": "#007bff",
    "backgroundColor": "#ffffff",
    "fontFamily": "Arial, sans-serif",
    "borderRadius": 8,
    "position": "bottom-right",
    "size": "medium",
    "welcomeMessage": "¡Hola! ¿En qué puedo ayudarte?",
    "placeholder": "Escribe tu mensaje...",
    "enableTyping": true,
    "enableSound": true,
    "customCss": ".chat-widget { box-shadow: 0 4px 6px rgba(0,0,0,0.1); }"
  },
  "isActive": true
}
```

#### ❌ Errores Comunes
```json
{
  "config": {
    "theme": "purple",                   // Error: Debe ser light, dark o auto
    "primaryColor": "not-a-color",       // Error: Debe ser color hexadecimal
    "borderRadius": -5,                  // Error: Debe ser >= 0
    "position": "center",                // Error: Posición inválida
    "size": "huge"                       // Error: Debe ser small, medium o large
  }
}
```

## 🗄️ Vectorstore Profile DTOs

### CreateVectorstoreProfileDto

#### ✅ Ejemplo Válido
```json
{
  "name": "Qdrant Local",
  "description": "Configuración para Qdrant local",
  "provider": "qdrant",
  "config": {
    "url": "http://localhost:6333",
    "apiKey": "optional-api-key",
    "collectionName": "my_collection",
    "dimensions": 1536,
    "metric": "cosine",
    "topK": 10,
    "scoreThreshold": 0.7
  },
  "isActive": true
}
```

#### ❌ Errores Comunes
```json
{
  "provider": "invalid-provider",        // Error: Debe ser qdrant, pinecone o weaviate
  "config": {
    "url": "not-a-url",                 // Error: Debe ser URL válida
    "dimensions": 0,                    // Error: Debe ser > 0
    "topK": 101,                        // Error: Máximo 100
    "scoreThreshold": 2                 // Error: Debe ser <= 1
  }
}
```

## 🔧 Valores por Defecto Automáticos

Cuando no se especifican, se aplicarán estos valores por defecto:

### Bot
- `description`: `""`
- `useVectorstore`: `false`
- `isActive`: `true`
- `settings`: `{}`

### LLM Profile
- `description`: `""`
- `maxTokens`: `4096`
- `temperature`: `0.7`
- `topP`: `1`
- `presencePenalty`: `0`
- `frequencyPenalty`: `0`
- `systemPrompt`: `"Eres un asistente útil y amigable."`
- `isActive`: `true`

### UI Profile
- `description`: `""`
- `theme`: `"light"`
- `primaryColor`: `"#007bff"`
- `backgroundColor`: `"#ffffff"`
- `fontFamily`: `"Arial, sans-serif"`
- `borderRadius`: `8`
- `position`: `"bottom-right"`
- `size`: `"medium"`
- `welcomeMessage`: `"¡Hola! ¿En qué puedo ayudarte?"`
- `placeholder`: `"Escribe tu mensaje..."`
- `enableTyping`: `true`
- `enableSound`: `true`
- `customCss`: `""`
- `isActive`: `true`

### Vectorstore Profile
- `description`: `""`
- `collectionName`: `"default_collection"`
- `dimensions`: `1536`
- `metric`: `"cosine"`
- `topK`: `10`
- `scoreThreshold`: `0.7`
- `isActive`: `true`

## 🚀 Configuración del ValidationPipe

El ValidationPipe está configurado globalmente con:

```typescript
new ValidationPipe({ 
  whitelist: true,                    // Solo propiedades permitidas
  forbidNonWhitelisted: true,        // Rechazar propiedades extra
  transform: true,                   // Transformar tipos automáticamente
  transformOptions: {
    enableImplicitConversion: true,  // Conversión automática de tipos
  },
  disableErrorMessages: false,       // Mostrar mensajes de error
  stopAtFirstError: false,          // Mostrar todos los errores
})
```

Esto garantiza que:
- ✅ Los datos se validen automáticamente
- ✅ Se apliquen valores por defecto
- ✅ Se transformen tipos (strings a numbers, etc.)
- ✅ Se rechacen propiedades no permitidas
- ✅ Se muestren mensajes de error descriptivos en español