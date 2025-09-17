import { Body, Controller, Get, Param, Post, Put, Delete, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { UiService } from './ui.service';
import { CreateWidgetConfigDto, UpdateWidgetConfigDto, GeneratePreviewDto } from './dto/widget.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { ROLES } from '../core/constants';
import { WidgetScriptService } from './services/widget-script.service';
import { WidgetAssetsService } from './services/widget-assets.service';

/**
 * Controller para gestión de UI y widgets
 */
@ApiTags('ui')
@Controller('ui')
export class UiController {
  constructor(
    private readonly uiService: UiService,
    private readonly widgetScript: WidgetScriptService,
    private readonly widgetAssets: WidgetAssetsService,
  ) {}

  /**
   * Crear configuración de widget
   */
  @Post('widgets')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear configuración de widget' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async createWidget(@Req() req: any, @Body() dto: CreateWidgetConfigDto) {
    const uid = req.user?.uid;
    return this.uiService.createConfig(uid, dto);
  }

  /**
   * Actualizar configuración de widget
   */
  @Put('widgets/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar configuración de widget' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async updateWidget(
    @Req() req: any,
    @Param('id') configId: string,
    @Body() dto: UpdateWidgetConfigDto
  ) {
    const uid = req.user?.uid;
    return this.uiService.updateConfig(uid, configId, dto);
  }

  /**
   * Obtener configuración de widget
   */
  @Get('widgets/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener configuración de widget' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getWidget(@Req() req: any, @Param('id') configId: string) {
    const uid = req.user?.uid;
    return this.uiService.findConfigById(uid, configId);
  }

  /**
   * Listar widgets del usuario
   */
  @Get('widgets')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar widgets del usuario' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async listWidgets(
    @Req() req: any,
    @Query('botId') botId?: string
  ) {
    const uid = req.user?.uid;
    return this.uiService.findConfigsByUser(uid, botId);
  }

  /**
   * Eliminar widget
   */
  @Delete('widgets/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar widget' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async deleteWidget(@Req() req: any, @Param('id') configId: string) {
    const uid = req.user?.uid;
    await this.uiService.deleteConfig(uid, configId);
    return { message: 'Widget deleted successfully' };
  }

  /**
   * Generar preview del widget
   */
  @Post('widgets/:id/preview')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generar preview del widget' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async generatePreview(
    @Req() req: any,
    @Param('id') configId: string,
    @Body() dto: GeneratePreviewDto
  ) {
    const uid = req.user?.uid;
    return this.uiService.generatePreview(uid, configId, dto);
  }

  /**
   * Obtener preview (público)
   */
  @Get('preview/:id')
  @ApiOperation({ summary: 'Obtener preview del widget (público)' })
  async getPreview(@Param('id') previewId: string) {
    return this.uiService.getPreview(previewId);
  }

  /**
   * Obtener configuración pública del widget
   */
  @Get('config/:id')
  @ApiOperation({ summary: 'Obtener configuración pública del widget' })
  async getPublicConfig(@Param('id') configId: string) {
    return this.uiService.getPublicConfig(configId);
  }

  /**
   * Obtener assets del widget
   */
  @Get('assets/:id')
  @ApiOperation({ summary: 'Obtener assets del widget' })
  async getAssets(@Param('id') configId: string) {
    return this.uiService.getAssets(configId);
  }

  /**
   * Generar código de embebido
   */
  @Get('widgets/:id/embed')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generar código de embebido' })
  @Auth({ roles: [ROLES.User, ROLES.Editor, ROLES.Admin] })
  async getEmbedCode(@Req() req: any, @Param('id') configId: string) {
    const uid = req.user?.uid;
    const config = await this.uiService.findConfigById(uid, configId);
    const embedCode = await this.widgetScript.generateEmbedCode(config);
    
    return {
      configId,
      embedCode,
      inlineScript: await this.widgetScript.generateInlineScript(config),
      moduleScript: await this.widgetScript.generateModuleScript(config),
      configJson: this.widgetScript.generateConfigJson(config),
    };
  }

  /**
   * Obtener CSS personalizado
   */
  @Get('css/:id')
  @ApiOperation({ summary: 'Obtener CSS personalizado del widget' })
  async getCustomCSS(
    @Param('id') configId: string,
    @Res() res: Response
  ) {
    const config = await this.uiService.getPublicConfig(configId);
    const css = this.widgetAssets.generateCustomCSS(configId, config.theme, config.layout);
    
    res.setHeader('Content-Type', 'text/css');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache por 1 hora
    res.send(css);
  }

  /**
   * Servir script del widget (público)
   */
  @Get('script/:id')
  @ApiOperation({ summary: 'Servir script del widget' })
  async getWidgetScript(
    @Param('id') configId: string,
    @Res() res: Response
  ) {
    const config = await this.uiService.getPublicConfig(configId);
    const script = await this.widgetScript.generateInlineScript(config);
    
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache por 1 hora
    res.send(script);
  }

  /**
   * Endpoint de salud para widgets
   */
  @Get('health')
  @ApiOperation({ summary: 'Health check para widgets' })
  getHealth() {
    return {
      status: 'ok',
      service: 'widget-ui',
      timestamp: new Date().toISOString(),
      version: process.env.WIDGET_VERSION || '1.0.0',
    };
  }
}