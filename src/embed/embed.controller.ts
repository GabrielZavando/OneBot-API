import { Controller, Get, Post, Put, Delete, Param, Body, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { EmbedService } from './embed.service';
import { CreateWidgetConfigDto, UpdateWidgetConfigDto } from './dto/widget-config.dto';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../common/constants';

@Controller('embed')
@ApiTags('embed')
export class EmbedController {
  constructor(private readonly embedService: EmbedService) {}

  @Get('widget/:chatbotId.js')
  @ApiOperation({ summary: 'Obtener script del widget para embebir' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
  @ApiResponse({ status: 200, description: 'Script JavaScript del widget' })
  async getWidgetScript(
    @Param('chatbotId') chatbotId: string,
    @Res() res: Response
  ) {
    const script = await this.embedService.generateWidgetScript(chatbotId);
    
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(script);
  }

  @Get('preview/:chatbotId')
  @ApiOperation({ summary: 'Página de preview del widget' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
  async getPreviewPage(@Param('chatbotId') chatbotId: string, @Res() res: Response) {
    const script = await this.embedService.generateWidgetScript(chatbotId);
    const baseUrl = process.env.API_URL || 'http://localhost:3000';
    
    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Preview - OneBot Widget</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 40px 20px;
        }
        .hero {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            margin-bottom: 30px;
            text-align: center;
        }
        h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 2.5rem;
        }
        .subtitle {
            color: #666;
            font-size: 1.2rem;
            margin-bottom: 30px;
        }
        .demo-section {
            background: white;
            border-radius: 16px;
            padding: 30px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.08);
            margin-bottom: 20px;
        }
        h2 {
            color: #333;
            margin-bottom: 15px;
            font-size: 1.5rem;
        }
        .code-block {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
            font-family: 'Monaco', 'Menlo', monospace;
            font-size: 14px;
            overflow-x: auto;
            margin: 20px 0;
            position: relative;
        }
        .copy-btn {
            position: absolute;
            top: 10px;
            right: 10px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 5px 10px;
            font-size: 12px;
            cursor: pointer;
        }
        .copy-btn:hover {
            background: #0056b3;
        }
        .feature-list {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin: 20px 0;
        }
        .feature {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 12px;
            text-align: center;
        }
        .feature-icon {
            font-size: 2rem;
            margin-bottom: 10px;
        }
        .cta {
            background: linear-gradient(135deg, #007bff, #0056b3);
            color: white;
            padding: 30px;
            border-radius: 16px;
            text-align: center;
            margin-top: 30px;
        }
        .cta h3 {
            margin-bottom: 10px;
            font-size: 1.5rem;
        }
        .widget-demo {
            position: relative;
            background: #f8f9fa;
            border-radius: 12px;
            padding: 40px;
            text-align: center;
            border: 2px dashed #dee2e6;
        }
        @media (max-width: 768px) {
            .container { padding: 20px 10px; }
            .hero, .demo-section { padding: 20px; }
            h1 { font-size: 2rem; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="hero">
            <h1>🤖 OneBot Widget</h1>
            <p class="subtitle">Widget de chat inteligente para tu sitio web</p>
            <div class="feature-list">
                <div class="feature">
                    <div class="feature-icon">🎨</div>
                    <h4>Personalizable</h4>
                    <p>Colores, posición y estilos</p>
                </div>
                <div class="feature">
                    <div class="feature-icon">📱</div>
                    <h4>Responsive</h4>
                    <p>Funciona en todos los dispositivos</p>
                </div>
                <div class="feature">
                    <div class="feature-icon">⚡</div>
                    <h4>Tiempo Real</h4>
                    <p>Respuestas instantáneas con streaming</p>
                </div>
                <div class="feature">
                    <div class="feature-icon">🔒</div>
                    <h4>Seguro</h4>
                    <p>Datos protegidos y encriptados</p>
                </div>
            </div>
        </div>

        <div class="demo-section">
            <h2>📋 Integración Simple</h2>
            <p>Solo agrega una línea de código a tu sitio web:</p>
            <div class="code-block">
                <button class="copy-btn" onclick="copyToClipboard('basic-script')">Copiar</button>
                <code id="basic-script">&lt;script src="${baseUrl}/api/v1/embed/widget/${chatbotId}.js"&gt;&lt;/script&gt;</code>
            </div>
        </div>

        <div class="demo-section">
            <h2>🎨 Personalización Avanzada</h2>
            <p>Configura colores, posición y comportamiento desde el panel de administración:</p>
            <div class="code-block">
                <button class="copy-btn" onclick="copyToClipboard('config-example')">Copiar</button>
                <code id="config-example">
// Configuración disponible:
{
  "styles": {
    "primaryColor": "#007bff",
    "secondaryColor": "#ffffff", 
    "accentColor": "#28a745",
    "backgroundColor": "#f8f9fa",
    "textColor": "#333333",
    "fontFamily": "Roboto, sans-serif",
    "fontSize": 14,
    "borderRadius": 12
  },
  "position": {
    "position": "bottom-right",
    "marginX": 20,
    "marginY": 20,
    "bubbleSize": 60
  },
  "behavior": {
    "welcomeMessage": "¡Hola! ¿En qué puedo ayudarte?",
    "placeholder": "Escribe tu mensaje...",
    "showAvatar": true,
    "autoOpen": false,
    "welcomeDelay": 1000
  },
  "size": {
    "chatWidth": 350,
    "chatHeight": 500,
    "responsive": true
  }
}
                </code>
            </div>
        </div>

        <div class="demo-section">
            <h2>🚀 Demo en Vivo</h2>
            <div class="widget-demo">
                <p><strong>¡El widget está activo en esta página!</strong></p>
                <p>Busca la burbuja de chat y haz clic para probarlo.</p>
                <p>El chat se conecta directamente a tu chatbot configurado.</p>
            </div>
        </div>

        <div class="cta">
            <h3>¿Listo para integrarlo?</h3>
            <p>Copia el código de arriba y pégalo antes del &lt;/body&gt; de tu sitio web.</p>
        </div>
    </div>

    <script>
        function copyToClipboard(elementId) {
            const element = document.getElementById(elementId);
            const text = element.textContent;
            navigator.clipboard.writeText(text).then(() => {
                const btn = element.parentElement.querySelector('.copy-btn');
                const originalText = btn.textContent;
                btn.textContent = '¡Copiado!';
                btn.style.background = '#28a745';
                setTimeout(() => {
                    btn.textContent = originalText;
                    btn.style.background = '#007bff';
                }, 2000);
            });
        }

        ${script}
    </script>
</body>
</html>`;
    
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }

  @Post('config/:chatbotId')
  @ApiOperation({ summary: 'Crear configuración de widget para un chatbot' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async createWidgetConfig(
    @Param('chatbotId') chatbotId: string,
    @Body() dto: CreateWidgetConfigDto
  ) {
    return this.embedService.createWidgetConfig(chatbotId, dto);
  }

  @Get('config/:chatbotId')
    @ApiOperation({ summary: 'Obtener configuración de widget por chatbot (privada, panel)' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
    @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async getWidgetConfig(@Param('chatbotId') chatbotId: string) {
    return this.embedService.getOrCreateWidgetConfig(chatbotId);
  }

  @Put('config/:chatbotId')
  @ApiOperation({ summary: 'Actualizar configuración de widget' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
  @Auth({ roles: [ROLES.Admin, ROLES.Editor] })
  async updateWidgetConfig(
    @Param('chatbotId') chatbotId: string,
    @Body() dto: UpdateWidgetConfigDto
  ) {
    return this.embedService.updateWidgetConfig(chatbotId, dto);
  }

  @Delete('config/:chatbotId')
  @ApiOperation({ summary: 'Eliminar configuración de widget' })
  @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
  @Auth({ roles: [ROLES.Admin] })
  async deleteWidgetConfig(@Param('chatbotId') chatbotId: string) {
    await this.embedService.deleteWidgetConfig(chatbotId);
    return { message: 'Configuración de widget eliminada' };
  }

  @Get('configs')
  @ApiOperation({ summary: 'Listar todas las configuraciones de widgets' })
  @Auth({ roles: [ROLES.Admin] })
  async getAllWidgetConfigs() {
    return this.embedService.getAllWidgetConfigs();
  }

    // Config pública consumida por el script del widget en sitios externos
    @Get('config/:chatbotId/public')
    @ApiOperation({ summary: 'Config pública para el widget (UI + metadatos del chatbot)' })
    @ApiParam({ name: 'chatbotId', description: 'ID del chatbot' })
    async getPublicConfig(@Param('chatbotId') chatbotId: string) {
        return this.embedService.getWidgetPublicConfig(chatbotId);
    }
}
