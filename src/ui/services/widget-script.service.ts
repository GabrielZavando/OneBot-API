import { Injectable } from '@nestjs/common';
import { WidgetConfig } from '../interfaces/widget.interface';

/**
 * Servicio para generación de scripts y códigos de widget
 */
@Injectable()
export class WidgetScriptService {
  
  /**
   * Generar URL de preview temporal
   */
  async generatePreviewUrl(config: WidgetConfig): Promise<string> {
    const baseUrl = process.env.WIDGET_BASE_URL || 'https://widget.onebot.app';
    return `${baseUrl}/preview/${config.id}`;
  }

  /**
   * Generar código de embebido
   */
  async generateEmbedCode(config: WidgetConfig): Promise<string> {
    const baseUrl = process.env.WIDGET_BASE_URL || 'https://widget.onebot.app';
    
    return `<!-- OneBot Widget -->
<script>
  (function() {
    var script = document.createElement('script');
    script.src = '${baseUrl}/widget.js';
    script.async = true;
    script.onload = function() {
      window.OneBotWidget.init({
        configId: '${config.id}',
        botId: '${config.botId}'
      });
    };
    document.head.appendChild(script);
  })();
</script>
<!-- End OneBot Widget -->`;
  }

  /**
   * Generar script personalizado con configuración inline
   */
  async generateInlineScript(config: WidgetConfig): Promise<string> {
    const baseUrl = process.env.WIDGET_BASE_URL || 'https://widget.onebot.app';
    
    return `<!-- OneBot Widget (Inline Config) -->
<script>
  window.OneBotConfig = ${JSON.stringify({
    botId: config.botId,
    theme: config.theme,
    layout: config.layout,
    branding: config.branding,
    behavior: config.behavior,
  }, null, 2)};
  
  (function() {
    var script = document.createElement('script');
    script.src = '${baseUrl}/widget.js';
    script.async = true;
    document.head.appendChild(script);
  })();
</script>
<!-- End OneBot Widget -->`;
  }

  /**
   * Generar JavaScript module
   */
  async generateModuleScript(config: WidgetConfig): Promise<string> {
    const baseUrl = process.env.WIDGET_BASE_URL || 'https://widget.onebot.app';
    
    return `import { OneBotWidget } from '${baseUrl}/widget.esm.js';

OneBotWidget.init({
  configId: '${config.id}',
  botId: '${config.botId}',
  theme: ${JSON.stringify(config.theme, null, 2)},
  layout: ${JSON.stringify(config.layout, null, 2)},
  branding: ${JSON.stringify(config.branding, null, 2)},
  behavior: ${JSON.stringify(config.behavior, null, 2)}
});`;
  }

  /**
   * Generar configuración JSON para API
   */
  generateConfigJson(config: WidgetConfig): string {
    return JSON.stringify({
      id: config.id,
      botId: config.botId,
      theme: config.theme,
      layout: config.layout,
      branding: config.branding,
      behavior: config.behavior,
      enabled: config.enabled,
    }, null, 2);
  }
}