export interface WidgetStyles {
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  fontFamily?: string;
  fontSize?: number;
  borderRadius?: number;
  boxShadow?: string;
}

export interface WidgetPosition {
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center-right' | 'center-left';
  marginX?: number;
  marginY?: number;
  bubbleSize?: number;
}

export interface WidgetBehavior {
  welcomeMessage?: string;
  placeholder?: string;
  showAvatar?: boolean;
  autoOpen?: boolean;
  welcomeDelay?: number;
  showTypingIndicator?: boolean;
  enableSounds?: boolean;
}

export interface WidgetSize {
  chatWidth?: number;
  chatHeight?: number;
  responsive?: boolean;
}

export interface WidgetConfig {
  id?: string;
  chatbotId: string;
  styles: WidgetStyles;
  position: WidgetPosition;
  behavior: WidgetBehavior;
  size: WidgetSize;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface WidgetScript {
  chatbotId: string;
  apiUrl: string;
  chatbotName: string;
  avatarUrl?: string;
  config: WidgetConfig;
}

// Configuración por defecto
export const DEFAULT_WIDGET_CONFIG: Omit<WidgetConfig, 'id' | 'chatbotId' | 'createdAt' | 'updatedAt'> = {
  styles: {
    primaryColor: '#007bff',
    secondaryColor: '#ffffff',
    accentColor: '#28a745',
    backgroundColor: '#f8f9fa',
    textColor: '#333333',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: 14,
    borderRadius: 12,
    boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
  },
  position: {
    position: 'bottom-right',
    marginX: 20,
    marginY: 20,
    bubbleSize: 60
  },
  behavior: {
    welcomeMessage: '¡Hola! ¿En qué puedo ayudarte?',
    placeholder: 'Escribe tu mensaje...',
    showAvatar: true,
    autoOpen: false,
    welcomeDelay: 1000,
    showTypingIndicator: true,
    enableSounds: false
  },
  size: {
    chatWidth: 350,
    chatHeight: 500,
    responsive: true
  },
  enabled: true
};
