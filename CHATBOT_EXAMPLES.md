# Nuevos DTOs con Validación Discriminada - Ejemplos de Uso

## 🎯 Características implementadas

### ✅ Validación Discriminada
- Solo acepta la configuración del proveedor seleccionado
- Rechaza configuraciones mixtas (ej: OpenAI + Gemini en el mismo payload)
- Validación específica por proveedor (rangos de temperatura, modelos válidos)

### ✅ Tipado Fuerte
- Configuraciones específicas por proveedor: `OpenAIConfigDto`, `GeminiConfigDto`, `AnthropicConfigDto`
- Herramientas (tools/functions) tipadas con `ToolSchemaDto`
- VectorStore configuración separada con `VectorStoreConfigDto`

## 📝 Ejemplos de Payloads

### OpenAI Chatbot (con Streaming)
```json
{
  "name": "Asistente OpenAI",
  "description": "Especializado en soporte técnico",
  "systemPrompt": "You are a helpful technical support assistant.",
  "avatarUrl": "https://example.com/openai-avatar.png",
  "llmProvider": "openai",
  "openai": {
    "model": "gpt-4o",
    "temperature": 0.7,
    "maxTokens": 1024,
    "topP": 1.0,
    "stream": true,
    "streamOptions": {
      "includeUsage": true
    },
    "presencePenalty": 0.1,
    "frequencyPenalty": 0.2,
    "tools": [
      {
        "name": "search_docs",
        "description": "Search technical documentation",
        "parameters": {
          "type": "object",
          "properties": {
            "query": { "type": "string" }
          }
        }
      }
    ],
    "toolChoice": "auto",
    "responseFormat": { "type": "json_object" }
  },
  "vectorstore": {
    "enabled": true,
    "collection": "tech_support_docs",
    "vectorSize": 1536
  },
  "active": true
}
```

### Gemini Chatbot (con Streaming)
```json
{
  "name": "Asistente Creativo",
  "description": "Especializado en escritura creativa",
  "systemPrompt": "You are a creative writing assistant that helps with storytelling.",
  "llmProvider": "gemini",
  "gemini": {
    "model": "gemini-1.5-pro",
    "temperature": 0.9,
    "topK": 40,
    "topP": 0.8,
    "maxOutputTokens": 2048,
    "stream": true,
    "stopSequences": ["END", "STOP"],
    "responseMimeType": "application/json",
    "tools": [
      {
        "name": "generate_plot",
        "description": "Generate story plot ideas"
      }
    ]
  },
  "active": true
}
```

### Anthropic Chatbot (sin Streaming)
```json
{
  "name": "Asistente Analítico",
  "description": "Especializado en análisis y research",
  "systemPrompt": "You are an analytical assistant focused on detailed research and analysis.",
  "llmProvider": "anthropic",
  "anthropic": {
    "model": "claude-3-5-sonnet-20240620",
    "temperature": 0.3,
    "maxTokens": 2048,
    "topP": 0.9,
    "topK": 20,
    "stream": false,
    "stopSequences": ["ANALYSIS_END"],
    "toolChoice": "auto"
  },
  "vectorstore": {
    "enabled": true,
    "collection": "research_papers",
    "vectorSize": 1024
  },
  "active": true
}
```

## ❌ Payloads que serán rechazados

### Configuración mixta (OpenAI + Gemini)
```json
{
  "name": "Invalid Chatbot",
  "systemPrompt": "Test",
  "llmProvider": "openai",
  "openai": { "model": "gpt-4o" },
  "gemini": { "model": "gemini-pro" }  // ❌ RECHAZADO: No puede tener ambos
}
```

### Proveedor sin configuración
```json
{
  "name": "Invalid Chatbot",
  "systemPrompt": "Test",
  "llmProvider": "openai"  // ❌ RECHAZADO: Falta configuración "openai"
}
```

### Valores fuera de rango
```json
{
  "name": "Invalid Chatbot",
  "systemPrompt": "Test",
  "llmProvider": "anthropic",
  "anthropic": {
    "model": "claude-3-opus",
    "temperature": 1.5  // ❌ RECHAZADO: Anthropic max temperature = 1.0
  }
}
```

## 🔧 Cambios en el Backend

### ChatbotsService.create()
- Extrae la configuración específica del proveedor seleccionado
- Normaliza la estructura para almacenamiento en Firestore
- Mantiene compatibilidad con el formato de storage existente
- **Soporte para streaming**: Preserva configuraciones de `stream` y `streamOptions`

### ChatbotsController
- Ejemplos de Swagger por cada proveedor
- Documentación clara de los campos requeridos/opcionales
- Validación automática en runtime
- **Ejemplos con streaming**: Muestra configuraciones para respuestas en tiempo real

## 📡 Streaming de Respuestas

### Configuración por Proveedor

#### OpenAI
```json
{
  "stream": true,
  "streamOptions": {
    "includeUsage": true  // Incluir métricas de tokens en el stream
  }
}
```

#### Gemini
```json
{
  "stream": true  // Habilita streaming simple
}
```

#### Anthropic
```json
{
  "stream": true  // Habilita streaming via Server-Sent Events
}
```

### Casos de Uso
- **Con streaming**: Interfaces de chat en tiempo real, respuestas largas, mejor UX
- **Sin streaming**: Respuestas cortas, análisis batch, cuando no necesitas tiempo real

### Implementación en Frontend
```javascript
// Ejemplo de consumo de streaming desde frontend
const response = await fetch('/api/v1/conversations/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  },
  body: JSON.stringify({
    chatbotId: 'your-chatbot-id',
    message: 'Hola, ¿cómo estás?',
    stream: true  // El chatbot debe tener stream: true configurado
  })
});

if (response.body) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');
    
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        // Mostrar el chunk incremental en la UI
        updateChatUI(data.content);
      }
    }
  }
}
```

## 🚀 Testing en Swagger

1. Ve a `http://localhost:3000/api/v1/docs`
2. Usa "Authorize" con tu Firebase Bearer token
3. Prueba POST `/api/v1/chatbots` con los ejemplos de arriba
4. Observa que payloads inválidos son rechazados con mensajes claros
5. **Nuevo**: Prueba POST `/api/v1/conversations/chat` para chatear con streaming

### Endpoint de Chat con Streaming

```bash
POST /api/v1/conversations/chat
```

**Payload ejemplo:**
```json
{
  "chatbotId": "your-chatbot-uuid",
  "message": "Hola, ¿cómo estás?",
  "stream": true,
  "conversationId": "optional-conversation-uuid",
  "metadata": {
    "source": "web-app",
    "userAgent": "Mozilla/5.0..."
  }
}
```

**Respuesta sin streaming:**
```json
{
  "conversationId": "conversation-uuid",
  "messageId": "message-uuid", 
  "response": "¡Hola! Estoy bien, gracias por preguntar.",
  "usage": {
    "promptTokens": 15,
    "completionTokens": 12,
    "totalTokens": 27
  },
  "metadata": {
    "provider": "openai",
    "chatbotId": "chatbot-uuid"
  }
}
```

**Respuesta con streaming (Server-Sent Events):**
```
data: {"conversationId":"conv-123","messageId":"pending","delta":"¡Hola!","done":false}

data: {"conversationId":"conv-123","messageId":"pending","delta":" Estoy","done":false}

data: {"conversationId":"conv-123","messageId":"pending","delta":" bien,","done":false}

data: {"conversationId":"conv-123","messageId":"msg-456","delta":" gracias.","done":true,"usage":{"totalTokens":27},"response":"¡Hola! Estoy bien, gracias."}
```

## 📊 Estructura en Firestore

```json
{
  "id": "auto-generated",
  "name": "Asistente OpenAI",
  "description": "...",
  "systemPrompt": "...",
  "avatarUrl": "...",
  "llmProvider": "openai",
  "providerConfig": {
    "model": "gpt-4o",
    "temperature": 0.7,
    "tools": [...]
  },
  "vectorstore": {
    "enabled": true,
    "collection": "...",
    "vectorSize": 1536
  },
  "active": true,
  "ownerId": "firebase-uid",
  "createdAt": "2025-08-27T...",
  "updatedAt": "2025-08-27T..."
}
```
