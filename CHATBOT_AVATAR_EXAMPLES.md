# Crear Chatbot con Avatar - Ejemplos de Uso

## 🖼️ **Upload de Avatar con Formulario**

### Desde JavaScript/TypeScript (Frontend)

```javascript
async function createChatbotWithAvatar(chatbotData, avatarFile) {
  const formData = new FormData();
  
  // Agregar la imagen del avatar
  if (avatarFile) {
    formData.append('avatar', avatarFile);
  }
  
  // Agregar datos del chatbot
  formData.append('name', chatbotData.name);
  formData.append('description', chatbotData.description);
  formData.append('systemPrompt', chatbotData.systemPrompt);
  formData.append('llmProvider', chatbotData.llmProvider);
  formData.append('active', chatbotData.active);
  
  // Configuración específica del proveedor
  if (chatbotData.llmProvider === 'openai') {
    formData.append('openai[model]', chatbotData.openai.model);
    formData.append('openai[temperature]', chatbotData.openai.temperature);
    formData.append('openai[maxTokens]', chatbotData.openai.maxTokens);
    formData.append('openai[stream]', chatbotData.openai.stream);
  }
  
  // Configuración vectorstore
  if (chatbotData.vectorstore) {
    formData.append('vectorstore[enabled]', chatbotData.vectorstore.enabled);
    formData.append('vectorstore[collection]', chatbotData.vectorstore.collection);
  }

  try {
    const response = await fetch('/api/v1/chatbots', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${firebaseToken}`
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const result = await response.json();
    console.log('Chatbot creado:', result);
    return result;
    
  } catch (error) {
    console.error('Error creando chatbot:', error);
    throw error;
  }
}
```

### Ejemplo de Uso

```javascript
// Datos del chatbot
const chatbotData = {
  name: 'Mi Asistente',
  description: 'Asistente de soporte técnico',
  systemPrompt: 'You are a helpful technical support assistant.',
  llmProvider: 'openai',
  active: true,
  openai: {
    model: 'gpt-4o',
    temperature: 0.7,
    maxTokens: 1024,
    stream: true
  },
  vectorstore: {
    enabled: true,
    collection: 'support_docs'
  }
};

// Obtener archivo del input file
const fileInput = document.getElementById('avatar-input');
const avatarFile = fileInput.files[0];

// Crear chatbot
createChatbotWithAvatar(chatbotData, avatarFile)
  .then(chatbot => {
    console.log('Chatbot creado exitosamente:', chatbot);
    // chatbot.avatarUrl contendrá la URL del avatar subido
  })
  .catch(error => {
    console.error('Error:', error);
  });
```

## 🔧 **Ejemplo con React**

```jsx
import React, { useState } from 'react';

function CreateChatbotForm() {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    systemPrompt: '',
    llmProvider: 'openai',
    'openai[model]': 'gpt-4o',
    'openai[temperature]': 0.7,
    'vectorstore[enabled]': true
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validar tipo de archivo
      if (!file.type.match(/\/(jpg|jpeg|png|webp)$/)) {
        alert('Solo se permiten archivos JPG, PNG, WebP o JPEG');
        return;
      }
      // Validar tamaño (5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('El archivo no puede ser mayor a 5MB');
        return;
      }
      setAvatarFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formDataToSend = new FormData();
    
    // Agregar avatar si existe
    if (avatarFile) {
      formDataToSend.append('avatar', avatarFile);
    }
    
    // Agregar todos los campos del formulario
    Object.keys(formData).forEach(key => {
      if (formData[key] !== '') {
        formDataToSend.append(key, formData[key]);
      }
    });

    try {
      const response = await fetch('/api/v1/chatbots', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${await getFirebaseToken()}`
        },
        body: formDataToSend
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Chatbot creado:', result);
        // Resetear formulario
        setFormData({});
        setAvatarFile(null);
      } else {
        console.error('Error en la respuesta:', response.status);
      }
    } catch (error) {
      console.error('Error creando chatbot:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} encType="multipart/form-data">
      <div>
        <label>Avatar:</label>
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
        />
        {avatarFile && (
          <p>Archivo seleccionado: {avatarFile.name}</p>
        )}
      </div>

      <div>
        <label>Nombre:</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          required
        />
      </div>

      <div>
        <label>Descripción:</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
        />
      </div>

      <div>
        <label>System Prompt:</label>
        <textarea
          value={formData.systemPrompt}
          onChange={(e) => setFormData({...formData, systemPrompt: e.target.value})}
          required
        />
      </div>

      <div>
        <label>Proveedor LLM:</label>
        <select
          value={formData.llmProvider}
          onChange={(e) => setFormData({...formData, llmProvider: e.target.value})}
        >
          <option value="openai">OpenAI</option>
          <option value="gemini">Gemini</option>
          <option value="anthropic">Anthropic</option>
        </select>
      </div>

      <button type="submit" disabled={loading}>
        {loading ? 'Creando...' : 'Crear Chatbot'}
      </button>
    </form>
  );
}
```

## 🧪 **Testing con cURL**

### Crear Chatbot con Avatar

```bash
curl -X POST "http://localhost:3000/api/v1/chatbots" \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -F "avatar=@/path/to/avatar.png" \
  -F "name=Mi Asistente" \
  -F "description=Asistente de prueba" \
  -F "systemPrompt=You are a helpful assistant." \
  -F "llmProvider=openai" \
  -F "openai[model]=gpt-4o" \
  -F "openai[temperature]=0.7" \
  -F "openai[maxTokens]=1024" \
  -F "openai[stream]=true" \
  -F "vectorstore[enabled]=true" \
  -F "vectorstore[collection]=test_docs" \
  -F "active=true"
```

### Crear Chatbot sin Avatar

```bash
curl -X POST "http://localhost:3000/api/v1/chatbots" \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -F "name=Asistente Sin Avatar" \
  -F "systemPrompt=You are a helpful assistant." \
  -F "llmProvider=openai" \
  -F "openai[model]=gpt-4o"
```

### Crear Chatbot con URL Externa

```bash
curl -X POST "http://localhost:3000/api/v1/chatbots" \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -F "name=Asistente URL Externa" \
  -F "avatar=https://example.com/avatar.png" \
  -F "systemPrompt=You are a helpful assistant." \
  -F "llmProvider=openai" \
  -F "openai[model]=gpt-4o"
```

## 📋 **Validaciones Automáticas**

### Tipos de Archivo Permitidos
- ✅ JPG / JPEG
- ✅ PNG  
- ✅ WebP
- ❌ GIF, BMP, SVG, etc.

### Tamaño Máximo
- **5MB** por archivo de avatar

### Respuesta de Error

```json
{
  "statusCode": 400,
  "message": "Solo se permiten archivos de imagen (JPG, PNG, WebP, JPEG)",
  "error": "Bad Request"
}
```

## 🔄 **Flujo Completo**

1. **Frontend** envía formulario con `multipart/form-data`
2. **NestJS** recibe archivo y datos del chatbot
3. **FileInterceptor** valida tipo y tamaño de archivo
4. **ChatbotsService** sube avatar a Firebase Storage
5. **Firebase Storage** genera URL pública
6. **Firestore** guarda chatbot con `avatarUrl`
7. **Respuesta** incluye chatbot creado con URL del avatar

## 🎯 **Ventajas del Nuevo Enfoque**

- ✅ **Upload directo** desde el frontend
- ✅ **Validación automática** de tipos y tamaños
- ✅ **URLs públicas** generadas automáticamente
- ✅ **Metadata** preservada (nombre original, usuario)
- ✅ **Compatibilidad** con URLs externas
- ✅ **Documentación Swagger** automática
- ✅ **Manejo de errores** robusto

## 🚀 **Ejemplo Completo en Vue.js**

```vue
<template>
  <form @submit.prevent="submitForm">
    <div>
      <label>Avatar:</label>
      <input 
        type="file" 
        @change="handleFileUpload"
        accept=".jpg,.jpeg,.png,.webp"
      >
      <div v-if="avatarPreview">
        <img :src="avatarPreview" width="100" height="100" />
      </div>
    </div>
    
    <div>
      <label>Nombre:</label>
      <input v-model="form.name" type="text" required>
    </div>
    
    <div>
      <label>System Prompt:</label>
      <textarea v-model="form.systemPrompt" required></textarea>
    </div>
    
    <button type="submit" :disabled="loading">
      {{ loading ? 'Creando...' : 'Crear Chatbot' }}
    </button>
  </form>
</template>

<script>
export default {
  data() {
    return {
      form: {
        name: '',
        systemPrompt: '',
        llmProvider: 'openai'
      },
      avatarFile: null,
      avatarPreview: null,
      loading: false
    }
  },
  methods: {
    handleFileUpload(event) {
      const file = event.target.files[0];
      if (file) {
        this.avatarFile = file;
        // Crear preview
        const reader = new FileReader();
        reader.onload = (e) => {
          this.avatarPreview = e.target.result;
        };
        reader.readAsDataURL(file);
      }
    },
    
    async submitForm() {
      this.loading = true;
      const formData = new FormData();
      
      if (this.avatarFile) {
        formData.append('avatar', this.avatarFile);
      }
      
      Object.keys(this.form).forEach(key => {
        formData.append(key, this.form[key]);
      });
      
      try {
        const response = await this.$http.post('/api/v1/chatbots', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${this.firebaseToken}`
          }
        });
        
        console.log('Chatbot creado:', response.data);
        this.$emit('chatbot-created', response.data);
        
      } catch (error) {
        console.error('Error:', error);
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>
```

¡Listo! Ahora tu sistema puede recibir imágenes de avatar directamente desde el frontend. 🎉
