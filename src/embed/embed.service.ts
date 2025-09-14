import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { ChatbotsService } from '../chatbots/chatbots.service';
import { CreateWidgetConfigDto, UpdateWidgetConfigDto } from './dto/widget-config.dto';
import { WidgetConfig, WidgetScript, DEFAULT_WIDGET_CONFIG } from './interfaces/widget-config.interface';

@Injectable()
export class EmbedService {
  private readonly logger = new Logger(EmbedService.name);

  constructor(
    private readonly firebase: FirebaseService,
    private readonly chatbotsService: ChatbotsService,
  ) {}

  private collection() {
    return this.firebase.getFirestore().collection('widget_configs');
  }

  // Crear configuración de widget para un chatbot
  async createWidgetConfig(chatbotId: string, dto: CreateWidgetConfigDto): Promise<WidgetConfig> {
    // Verificar que el chatbot existe
    const chatbot = await this.chatbotsService.findOne(chatbotId);
    if (!chatbot) {
      throw new NotFoundException('Chatbot no encontrado');
    }

    const configData = {
      chatbotId,
      styles: { ...DEFAULT_WIDGET_CONFIG.styles, ...dto.styles },
      position: { ...DEFAULT_WIDGET_CONFIG.position, ...dto.position },
      behavior: { ...DEFAULT_WIDGET_CONFIG.behavior, ...dto.behavior },
      size: { ...DEFAULT_WIDGET_CONFIG.size, ...dto.size },
      enabled: dto.enabled ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const ref = await this.collection().add(configData);
    const id = ref.id;

    this.logger.log(`Widget config creado para chatbot ${chatbotId}: ${id}`);
    return { id, ...configData } as WidgetConfig;
  }

  // Obtener configuración de widget por chatbot
  async getWidgetConfigByChatbot(chatbotId: string): Promise<WidgetConfig | null> {
    const snap = await this.collection()
      .where('chatbotId', '==', chatbotId)
      .limit(1)
      .get();

    if (snap.empty) {
      return null;
    }

    const doc = snap.docs[0];
    return { id: doc.id, ...doc.data() } as WidgetConfig;
  }

  // Obtener o crear configuración por defecto
  async getOrCreateWidgetConfig(chatbotId: string): Promise<WidgetConfig> {
    let config = await this.getWidgetConfigByChatbot(chatbotId);
    
    if (!config) {
      // Crear configuración por defecto
      config = await this.createWidgetConfig(chatbotId, {
        styles: DEFAULT_WIDGET_CONFIG.styles,
        position: DEFAULT_WIDGET_CONFIG.position,
        behavior: DEFAULT_WIDGET_CONFIG.behavior,
        size: DEFAULT_WIDGET_CONFIG.size,
        enabled: true,
      });
    }

    return config;
  }

  // Config pública para el widget: metadatos del chatbot + UI
  async getWidgetPublicConfig(chatbotId: string): Promise<any> {
    const chatbot = await this.chatbotsService.findOne(chatbotId);
    if (!chatbot) {
      throw new NotFoundException('Chatbot no encontrado');
    }

    // Obtener (o crear) widget config para posibles defaults adicionales
    const widgetCfg = await this.getOrCreateWidgetConfig(chatbotId);

    // Mapear widget config a UI del chatbot cuando el chatbot no tiene "ui"
    const mapWidgetToUi = () => {
      const styles = widgetCfg.styles || {};
      const position = widgetCfg.position || { position: 'bottom-right' } as any;
      const behavior = widgetCfg.behavior || {};
      const size = widgetCfg.size || {};
      return {
        theme: 'light',
        position: (position.position?.includes('right') ? (position.position?.includes('bottom') ? 'bottom-right' : 'top-right') : (position.position?.includes('bottom') ? 'bottom-left' : 'top-left')) as any,
        primaryColor: styles.primaryColor || '#0ea5e9',
        welcomeMessage: behavior.welcomeMessage || 'Hola, ¿en qué puedo ayudarte?',
        rounded: (styles.borderRadius ?? 12) > 0,
        width: size.chatWidth || 350,
        height: size.chatHeight || 500,
        launcherIcon: '💬',
      };
    };

    const ui = chatbot.ui || mapWidgetToUi();

    return {
      id: chatbotId,
      name: chatbot.name,
      description: chatbot.description ?? null,
      avatarUrl: chatbot.avatarUrl ?? null,
      ui,
      active: chatbot.active,
      llmProvider: chatbot.llmProvider,
      vectorstore: chatbot.vectorstore || null,
    };
  }

  // Actualizar configuración de widget
  async updateWidgetConfig(chatbotId: string, dto: UpdateWidgetConfigDto): Promise<WidgetConfig> {
    const existingConfig = await this.getWidgetConfigByChatbot(chatbotId);
    
    if (!existingConfig) {
      throw new NotFoundException('Configuración de widget no encontrada');
    }

    const updateData = {
      styles: { ...existingConfig.styles, ...dto.styles },
      position: { ...existingConfig.position, ...dto.position },
      behavior: { ...existingConfig.behavior, ...dto.behavior },
      size: { ...existingConfig.size, ...dto.size },
      enabled: dto.enabled ?? existingConfig.enabled,
      updatedAt: new Date().toISOString(),
    };

    await this.collection().doc(existingConfig.id!).update(updateData);
    
    this.logger.log(`Widget config actualizado para chatbot ${chatbotId}`);
    return { ...existingConfig, ...updateData } as WidgetConfig;
  }

  // Generar script del widget
  async generateWidgetScript(chatbotId: string): Promise<string> {
    const chatbot = await this.chatbotsService.findOne(chatbotId);
    if (!chatbot) {
      throw new NotFoundException('Chatbot no encontrado');
    }

    const config = await this.getOrCreateWidgetConfig(chatbotId);
    
    if (!config.enabled) {
      return this.generateDisabledScript();
    }

    const scriptData: WidgetScript = {
      chatbotId,
      apiUrl: process.env.API_URL || 'http://localhost:3000',
      chatbotName: chatbot.name,
      avatarUrl: chatbot.avatarUrl,
      config,
    };

    return this.buildWidgetScript(scriptData);
  }

  // Construir el script JavaScript del widget
  private buildWidgetScript(data: WidgetScript): string {
    return `
(function() {
  // Evitar cargar múltiples veces
  if (window.OneBotWidget_${data.chatbotId}) return;
  
  // Detectar base de la API a partir del src del script
  const scriptEl = document.currentScript;
  const scriptUrl = new URL(scriptEl.src);
  const apiBase = scriptUrl.origin + scriptUrl.pathname.replace(/\/embed\/widget\/.+$/, '');

  // Defaults mínimos de UI (lado cliente) por si falla el fetch
  const DEFAULT_UI = {
    theme: 'light',
    position: 'bottom-right',
    primaryColor: '#0ea5e9',
    welcomeMessage: 'Hola, ¿en qué puedo ayudarte?',
    rounded: true,
    width: 360,
    height: 520,
    launcherIcon: '💬',
  };

  function mapPublicToWidgetConfig(pub) {
    const ui = Object.assign({}, DEFAULT_UI, pub?.ui || {});
    return {
      chatbotId: pub?.id || '${data.chatbotId}',
      apiUrl: apiBase,
      chatbotName: pub?.name || 'Chatbot',
      avatarUrl: pub?.avatarUrl || null,
      config: {
        styles: {
          primaryColor: ui.primaryColor,
          secondaryColor: '#ffffff',
          accentColor: '#0056b3',
          backgroundColor: ui.theme === 'dark' ? '#0b0f19' : '#ffffff',
          textColor: ui.theme === 'dark' ? '#f2f2f2' : '#333333',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: 14,
          borderRadius: ui.rounded ? 12 : 6,
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
        },
        position: {
          position: ui.position,
          marginX: 20,
          marginY: 20,
          bubbleSize: 60
        },
        behavior: {
          welcomeMessage: ui.welcomeMessage,
          placeholder: 'Escribe tu mensaje...',
          showAvatar: true,
          autoOpen: false,
          welcomeDelay: 1000,
          showTypingIndicator: true,
          enableSounds: false
        },
        size: {
          chatWidth: ui.width,
          chatHeight: ui.height,
          responsive: true
        },
        enabled: pub?.active !== false
      }
    };
  }
  
  class OneBotWidget {
    constructor(config) {
      this.config = config;
      this.isOpen = false;
      this.conversation = null;
      this.messages = [];
      this.init();
    }
    
    init() {
      this.createStyles();
      this.createBubble();
      this.createChatWindow();
      this.attachEventListeners();
      
      // Auto-abrir si está configurado
      if (this.config.config.behavior.autoOpen) {
        setTimeout(() => this.openChat(), this.config.config.behavior.welcomeDelay || 1000);
      }
    }
    
    createStyles() {
      const style = document.createElement('style');
      style.id = 'onebot-widget-styles-${data.chatbotId}';
      
      const cfg = this.config.config;
      const styles = cfg.styles;
      const position = cfg.position;
      const size = cfg.size;
      
      // Calcular posición
      const isRight = position.position.includes('right');
      const isBottom = position.position.includes('bottom');
      const isCenter = position.position.includes('center');
      
      let bubblePosition = '';
      let chatPosition = '';
      
      if (isCenter) {
        bubblePosition = \`
          \${isRight ? 'right' : 'left'}: \${position.marginX || 20}px;
          top: 50%;
          transform: translateY(-50%);
        \`;
        chatPosition = \`
          \${isRight ? 'right' : 'left'}: \${(position.marginX || 20) + (position.bubbleSize || 60) + 10}px;
          top: 50%;
          transform: translateY(-50%);
        \`;
      } else {
        bubblePosition = \`
          \${isRight ? 'right' : 'left'}: \${position.marginX || 20}px;
          \${isBottom ? 'bottom' : 'top'}: \${position.marginY || 20}px;
        \`;
        chatPosition = \`
          \${isRight ? 'right' : 'left'}: \${position.marginX || 20}px;
          \${isBottom ? 'bottom' : 'top'}: \${(position.marginY || 20) + (position.bubbleSize || 60) + 10}px;
        \`;
      }
      
      style.textContent = \`
        .onebot-bubble-${data.chatbotId} {
          position: fixed;
          \${bubblePosition}
          width: \${position.bubbleSize || 60}px;
          height: \${position.bubbleSize || 60}px;
          border-radius: 50%;
          background: \${styles.primaryColor || '#007bff'};
          box-shadow: \${styles.boxShadow || '0 2px 12px rgba(0,0,0,0.15)'};
          cursor: pointer;
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          font-family: \${styles.fontFamily || 'system-ui'};
        }
        
        .onebot-bubble-${data.chatbotId}:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 20px rgba(0,0,0,0.25);
        }
        
        .onebot-bubble-${data.chatbotId} img {
          width: \${(position.bubbleSize || 60) - 16}px;
          height: \${(position.bubbleSize || 60) - 16}px;
          border-radius: 50%;
          object-fit: cover;
        }
        
        .onebot-bubble-icon-${data.chatbotId} {
          color: \${styles.secondaryColor || 'white'};
          font-size: \${Math.floor((position.bubbleSize || 60) * 0.4)}px;
        }
        
        .onebot-chat-window-${data.chatbotId} {
          position: fixed;
          \${chatPosition}
          width: \${size.chatWidth || 350}px;
          height: \${size.chatHeight || 500}px;
          background: \${styles.backgroundColor || 'white'};
          border-radius: \${styles.borderRadius || 12}px;
          box-shadow: \${styles.boxShadow || '0 8px 24px rgba(0,0,0,0.15)'};
          z-index: 999998;
          display: none;
          flex-direction: column;
          overflow: hidden;
          font-family: \${styles.fontFamily || 'system-ui'};
          font-size: \${styles.fontSize || 14}px;
          color: \${styles.textColor || '#333'};
        }
        
        .onebot-chat-header-${data.chatbotId} {
          background: \${styles.primaryColor || '#007bff'};
          color: \${styles.secondaryColor || 'white'};
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .onebot-chat-header-${data.chatbotId} img {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          object-fit: cover;
        }
        
        .onebot-chat-title-${data.chatbotId} {
          flex: 1;
          font-weight: 600;
          font-size: 16px;
        }
        
        .onebot-close-btn-${data.chatbotId} {
          background: none;
          border: none;
          color: \${styles.secondaryColor || 'white'};
          font-size: 20px;
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          transition: background-color 0.2s ease;
        }
        
        .onebot-close-btn-${data.chatbotId}:hover {
          background-color: rgba(255,255,255,0.2);
        }
        
        .onebot-messages-${data.chatbotId} {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .onebot-message-${data.chatbotId} {
          max-width: 80%;
          padding: 8px 12px;
          border-radius: \${styles.borderRadius || 12}px;
          font-size: \${styles.fontSize || 14}px;
          line-height: 1.4;
          word-wrap: break-word;
        }
        
        .onebot-message-${data.chatbotId}.user {
          align-self: flex-end;
          background: \${styles.primaryColor || '#007bff'};
          color: \${styles.secondaryColor || 'white'};
        }
        
        .onebot-message-${data.chatbotId}.bot {
          align-self: flex-start;
          background: #f1f3f4;
          color: \${styles.textColor || '#333'};
        }
        
        .onebot-typing-${data.chatbotId} {
          align-self: flex-start;
          background: #f1f3f4;
          padding: 12px 16px;
          border-radius: \${styles.borderRadius || 12}px;
          font-size: \${styles.fontSize || 14}px;
          color: #666;
          animation: onebot-pulse-${data.chatbotId} 1.5s infinite;
        }
        
        @keyframes onebot-pulse-${data.chatbotId} {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        .onebot-input-container-${data.chatbotId} {
          padding: 16px;
          border-top: 1px solid #e1e3e4;
          display: flex;
          gap: 8px;
        }
        
        .onebot-input-${data.chatbotId} {
          flex: 1;
          border: 1px solid #e1e3e4;
          border-radius: \${(styles.borderRadius || 12) * 1.5}px;
          padding: 8px 16px;
          font-size: \${styles.fontSize || 14}px;
          outline: none;
          font-family: inherit;
          transition: border-color 0.2s ease;
        }
        
        .onebot-input-${data.chatbotId}:focus {
          border-color: \${styles.primaryColor || '#007bff'};
        }
        
        .onebot-send-btn-${data.chatbotId} {
          background: \${styles.primaryColor || '#007bff'};
          color: \${styles.secondaryColor || 'white'};
          border: none;
          border-radius: 50%;
          width: 36px;
          height: 36px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background-color 0.2s ease;
          font-size: 16px;
        }
        
        .onebot-send-btn-${data.chatbotId}:hover {
          background: \${styles.accentColor || '#0056b3'};
        }
        
        .onebot-send-btn-${data.chatbotId}:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
        
        /* Responsive Design */
        @media (max-width: 480px) {
          .onebot-chat-window-${data.chatbotId} {
            width: calc(100vw - 40px) !important;
            height: calc(100vh - 140px) !important;
            \${size.responsive ? 'max-width: 100vw; max-height: 100vh;' : ''}
          }
        }
      \`;
      
      document.head.appendChild(style);
    }
    
    createBubble() {
      this.bubble = document.createElement('div');
      this.bubble.className = 'onebot-bubble-${data.chatbotId}';
      
      if (this.config.config.behavior.showAvatar && this.config.avatarUrl) {
        this.bubble.innerHTML = \`<img src="\${this.config.avatarUrl}" alt="Chat" />\`;
      } else {
        this.bubble.innerHTML = \`<span class="onebot-bubble-icon-${data.chatbotId}">💬</span>\`;
      }
      
      document.body.appendChild(this.bubble);
    }
    
    createChatWindow() {
      this.chatWindow = document.createElement('div');
      this.chatWindow.className = 'onebot-chat-window-${data.chatbotId}';
      
      const avatarImg = (this.config.config.behavior.showAvatar && this.config.avatarUrl) 
        ? \`<img src="\${this.config.avatarUrl}" alt="Avatar" />\` 
        : '';
      
      this.chatWindow.innerHTML = \`
        <div class="onebot-chat-header-${data.chatbotId}">
          \${avatarImg}
          <div class="onebot-chat-title-${data.chatbotId}">\${this.config.chatbotName}</div>
          <button class="onebot-close-btn-${data.chatbotId}">×</button>
        </div>
        <div class="onebot-messages-${data.chatbotId}"></div>
        <div class="onebot-input-container-${data.chatbotId}">
          <input type="text" class="onebot-input-${data.chatbotId}" placeholder="\${this.config.config.behavior.placeholder || 'Escribe tu mensaje...'}" />
          <button class="onebot-send-btn-${data.chatbotId}">→</button>
        </div>
      \`;
      
      document.body.appendChild(this.chatWindow);
      
      this.messagesContainer = this.chatWindow.querySelector('.onebot-messages-${data.chatbotId}');
      this.input = this.chatWindow.querySelector('.onebot-input-${data.chatbotId}');
      this.sendBtn = this.chatWindow.querySelector('.onebot-send-btn-${data.chatbotId}');
    }
    
    attachEventListeners() {
      // Toggle chat window
      this.bubble.addEventListener('click', () => this.toggleChat());
      
      // Close button
      this.chatWindow.querySelector('.onebot-close-btn-${data.chatbotId}')
        .addEventListener('click', () => this.closeChat());
      
      // Send message
      this.sendBtn.addEventListener('click', () => this.sendMessage());
      this.input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.sendMessage();
      });
    }
    
    toggleChat() {
      if (this.isOpen) {
        this.closeChat();
      } else {
        this.openChat();
      }
    }
    
    openChat() {
      this.chatWindow.style.display = 'flex';
      this.isOpen = true;
      this.input.focus();
      
      // Mensaje de bienvenida si es la primera vez
      if (this.messages.length === 0 && this.config.config.behavior.welcomeMessage) {
        setTimeout(() => {
          this.addMessage('bot', this.config.config.behavior.welcomeMessage);
        }, this.config.config.behavior.welcomeDelay || 500);
      }
    }
    
    closeChat() {
      this.chatWindow.style.display = 'none';
      this.isOpen = false;
    }
    
    async sendMessage() {
      const message = this.input.value.trim();
      if (!message) return;
      
      this.addMessage('user', message);
      this.input.value = '';
      this.sendBtn.disabled = true;
      
      if (this.config.config.behavior.showTypingIndicator) {
        this.showTyping();
      }
      
      try {
        const response = await this.callChatAPI(message);
        this.hideTyping();
        
        if (response.body) {
          await this.handleStreamResponse(response);
        } else {
          this.addMessage('bot', 'Lo siento, ha ocurrido un error.');
        }
      } catch (error) {
        this.hideTyping();
        this.addMessage('bot', 'Lo siento, ha ocurrido un error. Por favor, intenta de nuevo.');
      } finally {
        this.sendBtn.disabled = false;
      }
    }
    
    async callChatAPI(message) {
      const response = await fetch(\`\${this.config.apiUrl}/api/v1/conversations/chat\`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chatbotId: this.config.chatbotId,
          message,
          conversationId: this.conversation?.id,
          stream: true
        })
      });
      
      if (!response.ok) {
        throw new Error('Error en la respuesta del servidor');
      }
      
      return response;
    }
    
    async handleStreamResponse(response) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let currentMessage = '';
      let messageElement = null;
      
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          const lines = chunk.split('\\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') return;
              
              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  currentMessage += parsed.content;
                  
                  if (!messageElement) {
                    messageElement = this.addMessage('bot', currentMessage);
                  } else {
                    messageElement.textContent = currentMessage;
                  }
                  
                  this.scrollToBottom();
                }
              } catch (e) {
                // Ignorar líneas malformadas
              }
            }
          }
        }
      } catch (error) {
        console.error('Error procesando stream:', error);
      }
    }
    
    addMessage(sender, content) {
      const messageElement = document.createElement('div');
      messageElement.className = \`onebot-message-\${this.config.chatbotId} \${sender}\`;
      messageElement.textContent = content;
      
      this.messagesContainer.appendChild(messageElement);
      this.scrollToBottom();
      
      this.messages.push({ sender, content, timestamp: new Date() });
      return messageElement;
    }
    
    showTyping() {
      this.typingElement = document.createElement('div');
      this.typingElement.className = 'onebot-typing-${data.chatbotId}';
      this.typingElement.textContent = 'Escribiendo...';
      this.messagesContainer.appendChild(this.typingElement);
      this.scrollToBottom();
    }
    
    hideTyping() {
      if (this.typingElement) {
        this.typingElement.remove();
        this.typingElement = null;
      }
    }
    
    scrollToBottom() {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
  }
  
  // Inicializar: obtener config pública y montar
  async function bootstrap() {
    try {
  const res = await fetch(apiBase + '/embed/config/${data.chatbotId}/public', { credentials: 'omit' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const pub = await res.json();
      const CONFIG = mapPublicToWidgetConfig(pub);
      window.OneBotWidget_${data.chatbotId} = new OneBotWidget(CONFIG);
    } catch (err) {
      console.warn('[OneBot] No se pudo cargar la config pública, usando defaults.', err);
      const CONFIG = mapPublicToWidgetConfig({ id: '${data.chatbotId}', name: 'Chatbot', ui: DEFAULT_UI, active: true });
      window.OneBotWidget_${data.chatbotId} = new OneBotWidget(CONFIG);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();`;
  }

  // Script para widget deshabilitado
  private generateDisabledScript(): string {
    return `
// Widget deshabilitado
console.log('OneBot Widget está deshabilitado para este chatbot.');`;
  }

  // Eliminar configuración de widget
  async deleteWidgetConfig(chatbotId: string): Promise<void> {
    const config = await this.getWidgetConfigByChatbot(chatbotId);
    if (config?.id) {
      await this.collection().doc(config.id).delete();
      this.logger.log(`Widget config eliminado para chatbot ${chatbotId}`);
    }
  }

  // Listar todas las configuraciones de widgets
  async getAllWidgetConfigs(): Promise<WidgetConfig[]> {
    const snap = await this.collection().get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WidgetConfig));
  }
}
