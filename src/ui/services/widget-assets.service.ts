import { Injectable } from '@nestjs/common';
import { WidgetAssets } from '../interfaces/widget.interface';

/**
 * Servicio para gestión de assets del widget
 */
@Injectable()
export class WidgetAssetsService {
  
  /**
   * Generar URLs de assets para un widget
   */
  async generateAssets(configId: string): Promise<WidgetAssets> {
    const baseUrl = process.env.WIDGET_BASE_URL || 'https://widget.onebot.app';
    const version = process.env.WIDGET_VERSION || '1.0.0';
    
    return {
      scriptUrl: `${baseUrl}/widget.js?v=${version}`,
      stylesUrl: `${baseUrl}/widget.css?v=${version}`,
      iconUrl: `${baseUrl}/assets/icon.png`,
      logoUrl: `${baseUrl}/assets/logo.png`,
      version,
    };
  }

  /**
   * Generar CSS personalizado basado en la configuración
   */
  generateCustomCSS(configId: string, theme: any, layout: any): string {
    return `
/* OneBot Widget Custom Styles - Config: ${configId} */
.onebot-widget {
  --primary-color: ${theme.primaryColor};
  --secondary-color: ${theme.secondaryColor};
  --background-color: ${theme.backgroundColor};
  --text-color: ${theme.textColor};
  --user-message-color: ${theme.userMessageColor};
  --bot-message-color: ${theme.botMessageColor};
  --user-text-color: ${theme.userTextColor};
  --bot-text-color: ${theme.botTextColor};
  --border-radius: ${theme.borderRadius}px;
  --font-family: ${theme.fontFamily};
  --font-size: ${theme.fontSize}px;
  
  /* Layout */
  --widget-width: ${layout.width}px;
  --widget-height: ${layout.height}px;
  --trigger-size: ${layout.triggerSize}px;
  --offset-x: ${layout.offsetX}px;
  --offset-y: ${layout.offsetY}px;
}

.onebot-widget.position-${layout.position} {
  position: fixed;
  z-index: 9999;
}

.onebot-widget.position-bottom-right {
  bottom: var(--offset-y);
  right: var(--offset-x);
}

.onebot-widget.position-bottom-left {
  bottom: var(--offset-y);
  left: var(--offset-x);
}

.onebot-widget.position-top-right {
  top: var(--offset-y);
  right: var(--offset-x);
}

.onebot-widget.position-top-left {
  top: var(--offset-y);
  left: var(--offset-x);
}

.onebot-widget-container {
  width: var(--widget-width);
  height: var(--widget-height);
  background: var(--background-color);
  border-radius: var(--border-radius);
  font-family: var(--font-family);
  font-size: var(--font-size);
  color: var(--text-color);
  ${this.generateShadowCSS(theme.shadowLevel)}
}

.onebot-widget-trigger {
  width: var(--trigger-size);
  height: var(--trigger-size);
  background: var(--primary-color);
  border-radius: 50%;
  cursor: pointer;
  ${this.generateShadowCSS(theme.shadowLevel)}
}

.onebot-message-user {
  background: var(--user-message-color);
  color: var(--user-text-color);
  border-radius: var(--border-radius);
}

.onebot-message-bot {
  background: var(--bot-message-color);
  color: var(--bot-text-color);
  border-radius: var(--border-radius);
}

@media (max-width: ${layout.mobileBreakpoint}px) {
  .onebot-widget-container {
    width: ${layout.mobileWidth};
    height: ${layout.mobileHeight};
    position: fixed;
    top: 0;
    left: 0;
    border-radius: 0;
  }
}
`;
  }

  /**
   * Generar CSS para sombras
   */
  private generateShadowCSS(shadowLevel: string): string {
    switch (shadowLevel) {
      case 'small':
        return 'box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24);';
      case 'medium':
        return 'box-shadow: 0 3px 6px rgba(0, 0, 0, 0.16), 0 3px 6px rgba(0, 0, 0, 0.23);';
      case 'large':
        return 'box-shadow: 0 10px 20px rgba(0, 0, 0, 0.19), 0 6px 6px rgba(0, 0, 0, 0.23);';
      default:
        return 'box-shadow: none;';
    }
  }

  /**
   * Obtener iconos predeterminados
   */
  getDefaultIcons(): Record<string, string> {
    const baseUrl = process.env.WIDGET_BASE_URL || 'https://widget.onebot.app';
    
    return {
      chat: `${baseUrl}/icons/chat.svg`,
      close: `${baseUrl}/icons/close.svg`,
      send: `${baseUrl}/icons/send.svg`,
      attach: `${baseUrl}/icons/attach.svg`,
      microphone: `${baseUrl}/icons/microphone.svg`,
      bot: `${baseUrl}/icons/bot.svg`,
      user: `${baseUrl}/icons/user.svg`,
    };
  }

  /**
   * Validar URLs de assets
   */
  validateAssetUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generar manifest para PWA (si aplica)
   */
  generateWebManifest(branding: any): any {
    return {
      name: branding.companyName || 'OneBot Widget',
      short_name: 'OneBot',
      description: 'AI-powered customer support widget',
      start_url: '/',
      display: 'standalone',
      background_color: branding.backgroundColor || '#ffffff',
      theme_color: branding.primaryColor || '#007bff',
      icons: [
        {
          src: branding.companyLogo || '/assets/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: branding.companyLogo || '/assets/icon-512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
    };
  }
}