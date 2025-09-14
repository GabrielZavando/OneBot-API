# Módulo de Archivos - Documentación

## 🎯 Funcionalidades implementadas

### ✅ Upload de Avatares
- **Endpoint**: `POST /api/v1/files/avatars`
- **Formatos soportados**: JPG, PNG, WebP, GIF
- **Tamaño máximo**: 5MB
- **Almacenamiento**: Firebase Storage (público)
- **Metadata**: Firestore collection 'files'

### ✅ Upload de Documentos para RAG
- **Endpoint**: `POST /api/v1/files/documents/:chatbotId`
- **Formatos soportados**: PDF, DOCX, DOC, TXT, Markdown
- **Tamaño máximo**: 50MB
- **Procesamiento automático**: Extracción de texto + chunking + vectorstore

### ✅ Gestión de Archivos
- **Descargar**: `GET /api/v1/files/:fileId`
- **Metadata**: `GET /api/v1/files/:fileId/metadata`
- **Listar por chatbot**: `GET /api/v1/files/chatbots/:chatbotId`
- **Eliminar**: `DELETE /api/v1/files/:fileId`

## 📋 Ejemplos de Uso

### Upload Avatar

```bash
curl -X POST http://localhost:3000/api/v1/files/avatars \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -F "file=@avatar.png"
```

**Respuesta:**
```json
{
  "id": "firestore-generated-id",
  "fileName": "avatar.png",
  "url": "https://storage.googleapis.com/your-bucket/avatars/1234567890.png",
  "size": 45678,
  "mimeType": "image/png"
}
```

### Upload Documento para RAG

```bash
curl -X POST http://localhost:3000/api/v1/files/documents/chatbot-uuid \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -F "file=@manual.pdf" \
  -F "title=Manual de Usuario" \
  -F "description=Documentación técnica del producto" \
  -F "processForRAG=true" \
  -F "tags=manual,tecnico,soporte"
```

**Respuesta:**
```json
{
  "id": "document-id",
  "fileName": "manual.pdf",
  "size": 2567890,
  "mimeType": "application/pdf",
  "processed": false
}
```

### Crear Chatbot con Avatar

```json
{
  "name": "Asistente con Avatar",
  "systemPrompt": "You are a helpful assistant.",
  "avatar": "avatar-file-id",  // ID del archivo subido
  "llmProvider": "openai",
  "openai": {
    "model": "gpt-4o",
    "temperature": 0.7
  },
  "vectorstore": {
    "enabled": true,
    "collection": "support_docs"
  }
}
```

### Crear Chatbot con URL Externa

```json
{
  "name": "Asistente con URL",
  "systemPrompt": "You are a helpful assistant.",
  "avatar": "https://example.com/avatar.png",  // URL externa
  "llmProvider": "openai",
  "openai": {
    "model": "gpt-4o"
  }
}
```

## 🔧 Procesamiento de Documentos

### Flujo Automático

1. **Upload** → Archivo se sube a Firebase Storage
2. **Metadata** → Se guarda en Firestore collection 'files'
3. **Procesamiento** (si `processForRAG: true`):
   - Descarga del archivo
   - Extracción de texto según tipo de archivo
   - Chunking del texto (1000 chars con overlap de 100)
   - Generación de embeddings dummy (por ahora)
   - Upload a vectorstore con metadata
   - Actualización del estado a 'processed'

### Tipos de Archivo Soportados

| Tipo | MIME Type | Extracción |
|------|-----------|------------|
| PDF | `application/pdf` | Mock (pendiente pdf-parse) |
| Word | `application/vnd.openxmlformats...` | Mock (pendiente mammoth) |
| Texto | `text/plain` | Directo |
| Markdown | `text/markdown` | Directo |

### Chunking Inteligente

- **Tamaño**: 1000 caracteres por chunk
- **Overlap**: 100 caracteres entre chunks
- **Filtrado**: Elimina chunks < 50 caracteres
- **Separación**: Por oraciones completas

## 📊 Estructura en Firestore

### Collection 'files'

```json
{
  "id": "firestore-auto-id",
  "fileName": "manual_usuario.pdf",
  "originalName": "Manual de Usuario.pdf",
  "storagePath": "documents/chatbot-id/1234567890.pdf",
  "mimeType": "application/pdf",
  "size": 2567890,
  "type": "document",
  "chatbotId": "chatbot-uuid",
  "processed": true,
  "processedAt": "2025-08-27T...",
  "chunkCount": 25,
  "textLength": 15000,
  "title": "Manual de Usuario",
  "description": "Documentación completa del producto",
  "tags": ["manual", "tecnico", "soporte"],
  "createdAt": "2025-08-27T...",
  "updatedAt": "2025-08-27T..."
}
```

### En Vectorstore (Qdrant)

```json
{
  "id": "document-id_chunk_0",
  "vector": [0.1, 0.2, ..., 0.384],  // 384 dimensiones
  "payload": {
    "documentId": "document-id",
    "fileName": "manual_usuario.pdf",
    "title": "Manual de Usuario",
    "chunkIndex": 0,
    "text": "Este es el contenido del primer chunk...",
    "chatbotId": "chatbot-uuid",
    "tags": ["manual", "tecnico"],
    "createdAt": "2025-08-27T..."
  }
}
```

## 🛡️ Seguridad y Validaciones

### Permisos por Rol

| Endpoint | User | Editor | Admin |
|----------|------|--------|-------|
| Upload Avatar | ❌ | ❌ | ✅ |
| Upload Document | ❌ | ✅ | ✅ |
| Process Document | ❌ | ✅ | ✅ |
| Download File | ✅ | ✅ | ✅ |
| View Metadata | ✅ | ✅ | ✅ |
| List Files | ✅ | ✅ | ✅ |
| Delete File | ❌ | ❌ | ✅ |

### Validaciones

- **Tamaño**: Avatares 5MB, Documentos 50MB
- **Tipos**: Validación MIME type estricta
- **Existencia**: Verificación de chatbot antes de upload
- **Duplicados**: IDs únicos generados por Firebase

## 🔄 Integración con RAG

### En Conversaciones

Cuando un usuario hace una pregunta:

1. El sistema busca en vectorstore chunks relacionados
2. Filtra por `chatbotId` y opcionalmente por `tags`
3. Incluye el contexto de documentos en el prompt
4. El LLM genera respuesta basada en contexto + pregunta

### Ejemplo de Query RAG

```typescript
// En ConversationsController
const ragResult = await this.vectorstore.query({
  vector: questionEmbedding,
  topK: 3,
  filter: { 
    chatbotId: chatbot.id,
    tags: { $in: ['manual', 'soporte'] }
  }
});

const context = ragResult.matches
  .map(match => match.payload.text)
  .join('\n');

const prompt = `Contexto:\n${context}\n\nPregunta: ${userMessage}`;
```

## 🚀 Próximas Mejoras

### Embeddings Reales
- Integrar OpenAI embeddings API
- Support para diferentes modelos de embedding
- Configuración de dimensiones por chatbot

### Extracción de Texto Real
- Instalar `pdf-parse` para PDFs
- Instalar `mammoth` para Word docs
- Support para más formatos (Excel, PowerPoint)

### Features Avanzadas
- Versionado de documentos
- Búsqueda semántica en documentos
- Análisis de sentimientos
- Extracción de entidades

## 📝 Testing con Swagger

1. Ve a `http://localhost:3000/api/v1/docs`
2. Autorízate con tu Firebase token
3. Prueba los endpoints de files:
   - POST `/files/avatars` - Sube un avatar
   - POST `/files/documents/{chatbotId}` - Sube un documento
   - GET `/files/chatbots/{chatbotId}` - Lista archivos del chatbot

## 🎯 Comandos Útiles

```bash
# Crear chatbot con avatar
curl -X POST http://localhost:3000/api/v1/chatbots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "name": "Mi Chatbot",
    "systemPrompt": "You are helpful",
    "avatar": "file-id-here",
    "llmProvider": "openai",
    "openai": {"model": "gpt-4o"}
  }'

# Procesar documento manualmente
curl -X POST http://localhost:3000/api/v1/files/documents/doc-id/process \
  -H "Authorization: Bearer TOKEN"

# Descargar archivo
curl -X GET http://localhost:3000/api/v1/files/file-id \
  -H "Authorization: Bearer TOKEN" \
  -o downloaded-file.pdf
```
