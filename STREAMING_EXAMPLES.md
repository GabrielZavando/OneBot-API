# Streaming Chat - Ejemplos para Frontend

## 🎯 Implementación Cliente JavaScript/TypeScript

### Cliente básico para chat con streaming

```typescript
interface ChatMessage {
  chatbotId: string;
  message: string;
  conversationId?: string;
  stream?: boolean;
  metadata?: Record<string, any>;
}

interface ChatResponse {
  conversationId: string;
  messageId: string;
  response: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  metadata?: Record<string, any>;
}

interface StreamChunk {
  conversationId: string;
  messageId: string;
  delta: string;
  done: boolean;
  usage?: any;
  response?: string;
}

class ChatClient {
  private apiUrl: string;
  private authToken: string;

  constructor(apiUrl: string, authToken: string) {
    this.apiUrl = apiUrl;
    this.authToken = authToken;
  }

  // Chat sin streaming
  async sendMessage(payload: ChatMessage): Promise<ChatResponse> {
    const response = await fetch(`${this.apiUrl}/conversations/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.authToken}`
      },
      body: JSON.stringify({ ...payload, stream: false })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    }

    return response.json();
  }

  // Chat con streaming
  async sendMessageStream(
    payload: ChatMessage, 
    onChunk: (chunk: StreamChunk) => void,
    onComplete?: (fullResponse: string) => void,
    onError?: (error: Error) => void
  ): Promise<void> {
    try {
      const response = await fetch(`${this.apiUrl}/conversations/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.authToken}`
        },
        body: JSON.stringify({ ...payload, stream: true })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      if (!response.body) {
        throw new Error('No response body for streaming');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data: StreamChunk = JSON.parse(line.slice(6));
                fullResponse += data.delta;
                onChunk(data);
                
                if (data.done && onComplete) {
                  onComplete(fullResponse);
                }
              } catch (parseError) {
                console.warn('Error parsing SSE data:', parseError);
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      if (onError) {
        onError(error as Error);
      } else {
        throw error;
      }
    }
  }
}

// Ejemplo de uso
const chatClient = new ChatClient('http://localhost:3000/api/v1', 'your-firebase-token');

// Sin streaming
async function sendBasicMessage() {
  try {
    const response = await chatClient.sendMessage({
      chatbotId: 'chatbot-uuid',
      message: '¿Cuál es el estado del tiempo?',
      metadata: { source: 'web-app' }
    });
    
    console.log('Respuesta:', response.response);
    console.log('Tokens usados:', response.usage?.totalTokens);
  } catch (error) {
    console.error('Error:', error);
  }
}

// Con streaming
async function sendStreamingMessage() {
  const messageContainer = document.getElementById('chat-response');
  let currentMessage = '';

  await chatClient.sendMessageStream(
    {
      chatbotId: 'chatbot-uuid',
      message: 'Explícame la teoría de la relatividad',
      metadata: { source: 'web-app' }
    },
    // onChunk
    (chunk) => {
      currentMessage += chunk.delta;
      if (messageContainer) {
        messageContainer.textContent = currentMessage;
      }
      console.log('Chunk recibido:', chunk.delta);
    },
    // onComplete
    (fullResponse) => {
      console.log('Mensaje completo:', fullResponse);
      // Aquí puedes actualizar la UI final, guardar en histórico, etc.
    },
    // onError
    (error) => {
      console.error('Error en streaming:', error);
      if (messageContainer) {
        messageContainer.textContent = 'Error: ' + error.message;
      }
    }
  );
}
```

## ⚛️ Ejemplo con React

```typescript
import React, { useState, useCallback } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  streaming?: boolean;
}

const ChatComponent: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatClient] = useState(() => new ChatClient('http://localhost:3000/api/v1', 'your-token'));

  const sendMessage = useCallback(async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    // Añadir mensaje del usuario
    setMessages(prev => [...prev, userMessage]);
    
    // Crear mensaje del asistente temporal
    const assistantMessageId = (Date.now() + 1).toString();
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      streaming: true
    };
    
    setMessages(prev => [...prev, assistantMessage]);
    setInput('');
    setIsStreaming(true);

    try {
      await chatClient.sendMessageStream(
        {
          chatbotId: 'your-chatbot-id',
          message: input,
          stream: true
        },
        // onChunk
        (chunk) => {
          setMessages(prev => prev.map(msg => 
            msg.id === assistantMessageId 
              ? { ...msg, content: msg.content + chunk.delta }
              : msg
          ));
        },
        // onComplete
        (fullResponse) => {
          setMessages(prev => prev.map(msg => 
            msg.id === assistantMessageId 
              ? { ...msg, streaming: false }
              : msg
          ));
          setIsStreaming(false);
        },
        // onError
        (error) => {
          setMessages(prev => prev.map(msg => 
            msg.id === assistantMessageId 
              ? { ...msg, content: 'Error: ' + error.message, streaming: false }
              : msg
          ));
          setIsStreaming(false);
        }
      );
    } catch (error) {
      console.error('Error enviando mensaje:', error);
      setIsStreaming(false);
    }
  }, [input, isStreaming, chatClient]);

  return (
    <div className="chat-container">
      <div className="messages">
        {messages.map(message => (
          <div key={message.id} className={`message ${message.role}`}>
            <div className="content">
              {message.content}
              {message.streaming && <span className="cursor">▊</span>}
            </div>
            <div className="timestamp">
              {message.timestamp.toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>
      
      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Escribe tu mensaje..."
          disabled={isStreaming}
        />
        <button onClick={sendMessage} disabled={isStreaming || !input.trim()}>
          {isStreaming ? 'Enviando...' : 'Enviar'}
        </button>
      </div>
    </div>
  );
};

export default ChatComponent;
```

## 🎨 CSS para mejorar la experiencia

```css
.chat-container {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  background: #f5f5f5;
}

.message {
  margin-bottom: 15px;
  padding: 10px 15px;
  border-radius: 18px;
  max-width: 70%;
  word-wrap: break-word;
}

.message.user {
  background: #007bff;
  color: white;
  margin-left: auto;
  margin-right: 0;
}

.message.assistant {
  background: white;
  color: #333;
  border: 1px solid #ddd;
  margin-left: 0;
  margin-right: auto;
}

.cursor {
  animation: blink 1s infinite;
  color: #007bff;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

.input-area {
  display: flex;
  padding: 20px;
  background: white;
  border-top: 1px solid #ddd;
}

.input-area input {
  flex: 1;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 25px;
  margin-right: 10px;
  outline: none;
}

.input-area button {
  padding: 12px 24px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 25px;
  cursor: pointer;
}

.input-area button:disabled {
  background: #ccc;
  cursor: not-allowed;
}
```

## 🔧 Configuración de Chatbot para Streaming

```json
{
  "name": "Asistente Streaming",
  "systemPrompt": "You are a helpful assistant. Provide clear and concise responses.",
  "llmProvider": "openai",
  "openai": {
    "model": "gpt-4o",
    "temperature": 0.7,
    "maxTokens": 1024,
    "stream": true,
    "streamOptions": {
      "includeUsage": true
    }
  },
  "active": true
}
```

## 📱 Ejemplo para aplicaciones móviles (React Native)

```typescript
// Similar al ejemplo web, pero usando fetch nativo de React Native
import { EventSource } from 'react-native-sse';

class MobileChatClient {
  async sendMessageStreamMobile(payload: ChatMessage, onChunk: (chunk: any) => void) {
    // React Native requiere polyfill para EventSource o usar librerías específicas
    const eventSource = new EventSource(`${this.apiUrl}/conversations/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.authToken}`
      },
      body: JSON.stringify({ ...payload, stream: true })
    });

    eventSource.addEventListener('message', (event) => {
      const data = JSON.parse(event.data);
      onChunk(data);
    });

    return eventSource;
  }
}
```
