export interface ChatbotWidget {
  scriptUrl: string;
  previewUrl: string;
  configUrl: string;
  embedCode: string;
}

export interface ChatbotUI {
  theme?: 'light' | 'dark';
  position?: 'bottom-right' | 'bottom-left';
  primaryColor?: string;
  welcomeMessage?: string;
  rounded?: boolean;
  width?: number;
  height?: number;
  launcherIcon?: string;
}

export interface Chatbot {
  id: string;
  name: string;
  description?: string;
  systemPrompt: string;
  avatarUrl?: string;
  llmProvider: 'openai' | 'gemini' | 'anthropic';
  providerConfig: Record<string, any>;
  vectorstore?: {
    enabled: boolean;
    collection?: string;
    vectorSize?: number;
  };
  ui?: ChatbotUI;
  active: boolean;
  ownerId?: string;
  widget?: ChatbotWidget;
  createdAt: string;
  updatedAt: string;
}
