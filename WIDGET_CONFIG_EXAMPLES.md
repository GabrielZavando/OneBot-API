# 🎨 Configuración del Widget OneBot

## 📋 **Configuración Completa del Widget**

### Crear/Actualizar Configuración

```bash
# POST /api/v1/embed/config/{chatbotId}
# PUT /api/v1/embed/config/{chatbotId}
curl -X POST "http://localhost:3000/api/v1/embed/config/chatbot-123" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -d '{
    "styles": {
      "primaryColor": "#007bff",
      "secondaryColor": "#ffffff",
      "accentColor": "#28a745",
      "backgroundColor": "#f8f9fa",
      "textColor": "#333333",
      "fontFamily": "Roboto, sans-serif",
      "fontSize": 14,
      "borderRadius": 12,
      "boxShadow": "0 8px 24px rgba(0,0,0,0.15)"
    },
    "position": {
      "position": "bottom-right",
      "marginX": 20,
      "marginY": 20,
      "bubbleSize": 60
    },
    "behavior": {
      "welcomeMessage": "¡Hola! Soy tu asistente virtual. ¿En qué puedo ayudarte hoy?",
      "placeholder": "Escribe tu pregunta aquí...",
      "showAvatar": true,
      "autoOpen": false,
      "welcomeDelay": 1500,
      "showTypingIndicator": true,
      "enableSounds": false
    },
    "size": {
      "chatWidth": 350,
      "chatHeight": 500,
      "responsive": true
    },
    "enabled": true
  }'
```

## 🎨 **Temas Predefinidos**

### Tema Corporativo (Azul)
```json
{
  "styles": {
    "primaryColor": "#1e3a8a",
    "secondaryColor": "#ffffff",
    "accentColor": "#3b82f6",
    "backgroundColor": "#f8fafc",
    "textColor": "#1e293b",
    "fontFamily": "Inter, sans-serif",
    "fontSize": 14,
    "borderRadius": 8,
    "boxShadow": "0 10px 25px rgba(30, 58, 138, 0.15)"
  }
}
```

### Tema Moderno (Verde)
```json
{
  "styles": {
    "primaryColor": "#059669",
    "secondaryColor": "#ffffff",
    "accentColor": "#10b981",
    "backgroundColor": "#f0fdf4",
    "textColor": "#064e3b",
    "fontFamily": "Poppins, sans-serif",
    "fontSize": 15,
    "borderRadius": 16,
    "boxShadow": "0 8px 32px rgba(5, 150, 105, 0.12)"
  }
}
```

### Tema Minimalista (Gris)
```json
{
  "styles": {
    "primaryColor": "#6b7280",
    "secondaryColor": "#ffffff",
    "accentColor": "#9ca3af",
    "backgroundColor": "#ffffff",
    "textColor": "#374151",
    "fontFamily": "system-ui, sans-serif",
    "fontSize": 13,
    "borderRadius": 24,
    "boxShadow": "0 4px 16px rgba(0, 0, 0, 0.08)"
  }
}
```

### Tema Oscuro
```json
{
  "styles": {
    "primaryColor": "#1f2937",
    "secondaryColor": "#ffffff",
    "accentColor": "#4f46e5",
    "backgroundColor": "#111827",
    "textColor": "#f9fafb",
    "fontFamily": "SF Pro Display, sans-serif",
    "fontSize": 14,
    "borderRadius": 12,
    "boxShadow": "0 12px 40px rgba(0, 0, 0, 0.3)"
  }
}
```

## 📍 **Posiciones Disponibles**

### Bottom Right (Por defecto)
```json
{
  "position": {
    "position": "bottom-right",
    "marginX": 20,
    "marginY": 20,
    "bubbleSize": 60
  }
}
```

### Bottom Left
```json
{
  "position": {
    "position": "bottom-left",
    "marginX": 20,
    "marginY": 20,
    "bubbleSize": 60
  }
}
```

### Centro Derecho (Ideal para desktop)
```json
{
  "position": {
    "position": "center-right",
    "marginX": 20,
    "marginY": 0,
    "bubbleSize": 70
  }
}
```

### Top Right (Para páginas largas)
```json
{
  "position": {
    "position": "top-right",
    "marginX": 20,
    "marginY": 80,
    "bubbleSize": 55
  }
}
```

## 🎯 **Comportamientos Avanzados**

### Auto-abrir con delay
```json
{
  "behavior": {
    "welcomeMessage": "👋 ¡Bienvenido! ¿Necesitas ayuda para encontrar algo?",
    "autoOpen": true,
    "welcomeDelay": 3000,
    "placeholder": "¿Qué estás buscando?",
    "showTypingIndicator": true
  }
}
```

### Silencioso (sin auto-abrir)
```json
{
  "behavior": {
    "welcomeMessage": "Hola, estoy aquí para ayudarte.",
    "autoOpen": false,
    "welcomeDelay": 0,
    "placeholder": "Escribe tu mensaje...",
    "showTypingIndicator": false,
    "enableSounds": false
  }
}
```

### Proactivo (para soporte)
```json
{
  "behavior": {
    "welcomeMessage": "🚀 ¿Tienes alguna pregunta sobre nuestros productos? ¡Estoy aquí para ayudarte!",
    "autoOpen": true,
    "welcomeDelay": 5000,
    "placeholder": "Pregúntame sobre productos, precios, envíos...",
    "showTypingIndicator": true,
    "showAvatar": true
  }
}
```

## 📱 **Tamaños Responsive**

### Compacto (móviles pequeños)
```json
{
  "size": {
    "chatWidth": 280,
    "chatHeight": 400,
    "responsive": true
  }
}
```

### Estándar (recomendado)
```json
{
  "size": {
    "chatWidth": 350,
    "chatHeight": 500,
    "responsive": true
  }
}
```

### Grande (desktop amplio)
```json
{
  "size": {
    "chatWidth": 420,
    "chatHeight": 600,
    "responsive": true
  }
}
```

## 🛠️ **Configuraciones por Sector**

### E-commerce
```json
{
  "styles": {
    "primaryColor": "#ff6b35",
    "accentColor": "#f7931e",
    "backgroundColor": "#fffbf7"
  },
  "behavior": {
    "welcomeMessage": "🛍️ ¡Hola! ¿Puedo ayudarte a encontrar el producto perfecto?",
    "placeholder": "Buscar productos, tallas, disponibilidad...",
    "autoOpen": true,
    "welcomeDelay": 4000
  },
  "position": {
    "position": "bottom-right",
    "bubbleSize": 65
  }
}
```

### Soporte Técnico
```json
{
  "styles": {
    "primaryColor": "#2563eb",
    "backgroundColor": "#eff6ff",
    "textColor": "#1e3a8a"
  },
  "behavior": {
    "welcomeMessage": "🔧 Soporte técnico disponible. ¿Qué problema necesitas resolver?",
    "placeholder": "Describe tu problema técnico...",
    "autoOpen": false,
    "showTypingIndicator": true
  }
}
```

### Educación
```json
{
  "styles": {
    "primaryColor": "#7c3aed",
    "accentColor": "#a855f7",
    "backgroundColor": "#faf5ff",
    "fontFamily": "Georgia, serif"
  },
  "behavior": {
    "welcomeMessage": "📚 ¡Hola estudiante! ¿En qué tema puedo asistirte hoy?",
    "placeholder": "Pregunta sobre materias, tareas, conceptos...",
    "welcomeDelay": 2000
  }
}
```

### Salud/Bienestar
```json
{
  "styles": {
    "primaryColor": "#059669",
    "backgroundColor": "#ecfdf5",
    "borderRadius": 20,
    "fontFamily": "Source Sans Pro, sans-serif"
  },
  "behavior": {
    "welcomeMessage": "🌿 Bienvenido. Estoy aquí para ayudarte con información general de bienestar.",
    "placeholder": "Consulta sobre servicios de salud...",
    "autoOpen": false
  }
}
```

## 🔄 **Flujo de Gestión**

### 1. Crear Chatbot
```bash
POST /api/v1/chatbots
# Respuesta incluye widget info automáticamente:
{
  "id": "chatbot-123",
  "name": "Mi Asistente",
  "widget": {
    "scriptUrl": "https://api.onebot.com/embed/widget/chatbot-123.js",
    "previewUrl": "https://api.onebot.com/embed/preview/chatbot-123",
    "configUrl": "https://api.onebot.com/embed/config/chatbot-123",
    "embedCode": "<script src=\"https://api.onebot.com/embed/widget/chatbot-123.js\"></script>"
  }
}
```

### 2. Configurar Widget
```bash
POST /api/v1/embed/config/chatbot-123
# Con configuración personalizada
```

### 3. Obtener Script
```bash
GET /api/v1/embed/widget/chatbot-123.js
# Script listo para usar
```

### 4. Vista Previa
```bash
GET /api/v1/embed/preview/chatbot-123
# Página de demo interactiva
```

## 📊 **Endpoints Disponibles**

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| `GET` | `/embed/widget/{id}.js` | Script del widget | No |
| `GET` | `/embed/preview/{id}` | Página de preview | No |
| `POST` | `/embed/config/{id}` | Crear configuración | Admin/Editor |
| `GET` | `/embed/config/{id}` | Obtener configuración | No |
| `PUT` | `/embed/config/{id}` | Actualizar configuración | Admin/Editor |
| `DELETE` | `/embed/config/{id}` | Eliminar configuración | Admin |
| `GET` | `/embed/configs` | Listar todas las configs | Admin |

## 🎉 **¡Widget Listo!**

Con esta configuración persistente, cada chatbot puede tener:

- ✅ **Estilos únicos** guardados en base de datos
- ✅ **Posicionamiento personalizado** por proyecto
- ✅ **Comportamiento configurable** según necesidades
- ✅ **Responsive automático** para todos los dispositivos
- ✅ **Script auto-generado** con la configuración aplicada
- ✅ **Preview interactivo** para testing
- ✅ **Gestión completa** via API REST

### Ejemplo de Integración Final:

```html
<!-- En cualquier sitio web -->
<script src="https://api.onebot.com/embed/widget/chatbot-123.js"></script>

<!-- El widget se renderiza automáticamente con la configuración guardada -->
```

¡El widget se adapta automáticamente a la configuración guardada en la base de datos! 🚀
