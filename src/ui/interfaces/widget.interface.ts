/**
 * Configuración completa del widget
 */
export interface WidgetConfig {
  id: string;
  botId: string;
  name: string;
  
  // Configuración visual
  theme: WidgetTheme;
  layout: WidgetLayout;
  branding: WidgetBranding;
  
  // Configuración de comportamiento
  behavior: WidgetBehavior;
  
  // Estado
  enabled: boolean;
  
  // Metadata
  metadata?: Record<string, any>;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Tema visual del widget
 */
export interface WidgetTheme {
  // Colores principales
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  
  // Colores del chat
  userMessageColor: string;
  botMessageColor: string;
  userTextColor: string;
  botTextColor: string;
  
  // Bordes y sombras
  borderRadius: number;
  shadowLevel: 'none' | 'small' | 'medium' | 'large';
  
  // Fuentes
  fontFamily: string;
  fontSize: number;
}

/**
 * Layout y posicionamiento del widget
 */
export interface WidgetLayout {
  // Posición en la pantalla
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  
  // Offsets desde la posición
  offsetX: number;
  offsetY: number;
  
  // Tamaño del widget
  width: number;
  height: number;
  
  // Tamaño del trigger button
  triggerSize: number;
  
  // Comportamiento responsive
  mobileBreakpoint: number;
  mobileWidth: string;
  mobileHeight: string;
}

/**
 * Branding y personalización
 */
export interface WidgetBranding {
  // Logo y avatares
  companyLogo?: string;
  botAvatar?: string;
  
  // Textos personalizados
  welcomeMessage: string;
  triggerText: string;
  inputPlaceholder: string;
  
  // Enlaces y contacto
  websiteUrl?: string;
  contactEmail?: string;
  
  // Términos y privacidad
  privacyPolicyUrl?: string;
  termsOfServiceUrl?: string;
}

/**
 * Comportamiento del widget
 */
export interface WidgetBehavior {
  // Activación automática
  autoOpen: boolean;
  autoOpenDelay: number; // segundos
  
  // Persistencia
  rememberConversation: boolean;
  sessionTimeout: number; // minutos
  
  // Limitaciones
  maxMessagesPerSession: number;
  rateLimitPerMinute: number;
  
  // Funcionalidades
  allowFileUpload: boolean;
  allowVoiceInput: boolean;
  showTypingIndicator: boolean;
  playNotificationSound: boolean;
  
  // Analytics
  trackEvents: boolean;
  googleAnalyticsId?: string;
}

/**
 * Preview del widget (para testing)
 */
export interface WidgetPreview {
  id?: string;
  configId: string;
  previewUrl: string;
  embedCode: string;
  lastGenerated: Date;
  expiresAt: Date;
}

/**
 * Assets del widget
 */
export interface WidgetAssets {
  scriptUrl: string;
  stylesUrl: string;
  iconUrl?: string;
  logoUrl?: string;
  version: string;
}

/**
 * Configuración por defecto
 */
export const DEFAULT_WIDGET_CONFIG: Omit<WidgetConfig, 'id' | 'botId' | 'name' | 'createdAt' | 'updatedAt'> = {
  theme: {
    primaryColor: '#007bff',
    secondaryColor: '#6c757d',
    backgroundColor: '#ffffff',
    textColor: '#333333',
    userMessageColor: '#007bff',
    botMessageColor: '#f1f3f5',
    userTextColor: '#ffffff',
    botTextColor: '#333333',
    borderRadius: 8,
    shadowLevel: 'medium',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: 14,
  },
  layout: {
    position: 'bottom-right',
    offsetX: 20,
    offsetY: 20,
    width: 350,
    height: 500,
    triggerSize: 60,
    mobileBreakpoint: 768,
    mobileWidth: '100%',
    mobileHeight: '100vh',
  },
  branding: {
    welcomeMessage: '¡Hola! ¿En qué puedo ayudarte?',
    triggerText: 'Chat',
    inputPlaceholder: 'Escribe tu mensaje...',
  },
  behavior: {
    autoOpen: false,
    autoOpenDelay: 3,
    rememberConversation: true,
    sessionTimeout: 30,
    maxMessagesPerSession: 100,
    rateLimitPerMinute: 10,
    allowFileUpload: false,
    allowVoiceInput: false,
    showTypingIndicator: true,
    playNotificationSound: false,
    trackEvents: true,
  },
  enabled: true,
};