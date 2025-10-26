import { IsString, IsBoolean, IsNumber, IsOptional, IsObject, IsIn, IsUrl, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para configuración de tema
 */
export class WidgetThemeDto {
  @ApiPropertyOptional({ description: 'Color primario HEX' })
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @ApiPropertyOptional({ description: 'Color secundario HEX' })
  @IsOptional()
  @IsString()
  secondaryColor?: string;

  @ApiPropertyOptional({ description: 'Color de fondo HEX' })
  @IsOptional()
  @IsString()
  backgroundColor?: string;

  @ApiPropertyOptional({ description: 'Color de texto HEX' })
  @IsOptional()
  @IsString()
  textColor?: string;

  @ApiPropertyOptional({ description: 'Color de mensajes del usuario HEX' })
  @IsOptional()
  @IsString()
  userMessageColor?: string;

  @ApiPropertyOptional({ description: 'Color de mensajes del bot HEX' })
  @IsOptional()
  @IsString()
  botMessageColor?: string;

  @ApiPropertyOptional({ description: 'Color de texto del usuario HEX' })
  @IsOptional()
  @IsString()
  userTextColor?: string;

  @ApiPropertyOptional({ description: 'Color de texto del bot HEX' })
  @IsOptional()
  @IsString()
  botTextColor?: string;

  @ApiPropertyOptional({ description: 'Radio de borde', minimum: 0, maximum: 50 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  borderRadius?: number;

  @ApiPropertyOptional({ description: 'Nivel de sombra', enum: ['none', 'small', 'medium', 'large'] })
  @IsOptional()
  @IsIn(['none', 'small', 'medium', 'large'])
  shadowLevel?: 'none' | 'small' | 'medium' | 'large';

  @ApiPropertyOptional({ description: 'Familia tipográfica' })
  @IsOptional()
  @IsString()
  fontFamily?: string;

  @ApiPropertyOptional({ description: 'Tamaño de fuente', minimum: 10, maximum: 24 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(24)
  fontSize?: number;
}

/**
 * DTO para configuración de layout
 */
export class WidgetLayoutDto {
  @ApiPropertyOptional({ description: 'Posición', enum: ['bottom-right', 'bottom-left', 'top-right', 'top-left'] })
  @IsOptional()
  @IsIn(['bottom-right', 'bottom-left', 'top-right', 'top-left'])
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

  @ApiPropertyOptional({ description: 'Offset horizontal', minimum: 0, maximum: 200 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(200)
  offsetX?: number;

  @ApiPropertyOptional({ description: 'Offset vertical', minimum: 0, maximum: 200 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(200)
  offsetY?: number;

  @ApiPropertyOptional({ description: 'Ancho del widget', minimum: 250, maximum: 600 })
  @IsOptional()
  @IsNumber()
  @Min(250)
  @Max(600)
  width?: number;

  @ApiPropertyOptional({ description: 'Alto del widget', minimum: 300, maximum: 800 })
  @IsOptional()
  @IsNumber()
  @Min(300)
  @Max(800)
  height?: number;

  @ApiPropertyOptional({ description: 'Tamaño del botón trigger', minimum: 40, maximum: 100 })
  @IsOptional()
  @IsNumber()
  @Min(40)
  @Max(100)
  triggerSize?: number;

  @ApiPropertyOptional({ description: 'Breakpoint móvil', minimum: 320, maximum: 1024 })
  @IsOptional()
  @IsNumber()
  @Min(320)
  @Max(1024)
  mobileBreakpoint?: number;

  @ApiPropertyOptional({ description: 'Ancho móvil (CSS)' })
  @IsOptional()
  @IsString()
  mobileWidth?: string;

  @ApiPropertyOptional({ description: 'Alto móvil (CSS)' })
  @IsOptional()
  @IsString()
  mobileHeight?: string;
}

/**
 * DTO para configuración de branding
 */
export class WidgetBrandingDto {
  @ApiPropertyOptional({ description: 'Logo de la compañía (URL)' })
  @IsOptional()
  @IsUrl()
  companyLogo?: string;

  @ApiPropertyOptional({ description: 'Avatar del bot (URL)' })
  @IsOptional()
  @IsUrl()
  botAvatar?: string;

  @ApiPropertyOptional({ description: 'Mensaje de bienvenida' })
  @IsOptional()
  @IsString()
  welcomeMessage?: string;

  @ApiPropertyOptional({ description: 'Texto del botón trigger' })
  @IsOptional()
  @IsString()
  triggerText?: string;

  @ApiPropertyOptional({ description: 'Placeholder del input' })
  @IsOptional()
  @IsString()
  inputPlaceholder?: string;

  @ApiPropertyOptional({ description: 'URL del sitio web' })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiPropertyOptional({ description: 'Email de contacto' })
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiPropertyOptional({ description: 'URL de privacidad' })
  @IsOptional()
  @IsUrl()
  privacyPolicyUrl?: string;

  @ApiPropertyOptional({ description: 'URL de términos' })
  @IsOptional()
  @IsUrl()
  termsOfServiceUrl?: string;
}

/**
 * DTO para configuración de comportamiento
 */
export class WidgetBehaviorDto {
  @ApiPropertyOptional({ description: 'Abrir automáticamente el widget' })
  @IsOptional()
  @IsBoolean()
  autoOpen?: boolean;

  @ApiPropertyOptional({ description: 'Demora para autoOpen (segundos)', minimum: 0, maximum: 60 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(60)
  autoOpenDelay?: number;

  @ApiPropertyOptional({ description: 'Recordar conversación entre sesiones' })
  @IsOptional()
  @IsBoolean()
  rememberConversation?: boolean;

  @ApiPropertyOptional({ description: 'Tiempo de expiración de sesión (minutos)', minimum: 5, maximum: 1440 })
  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(1440)
  sessionTimeout?: number;

  @ApiPropertyOptional({ description: 'Límite de mensajes por sesión', minimum: 10, maximum: 1000 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(1000)
  maxMessagesPerSession?: number;

  @ApiPropertyOptional({ description: 'Rate limit por minuto', minimum: 1, maximum: 60 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(60)
  rateLimitPerMinute?: number;

  @ApiPropertyOptional({ description: 'Permitir subida de archivos' })
  @IsOptional()
  @IsBoolean()
  allowFileUpload?: boolean;

  @ApiPropertyOptional({ description: 'Permitir input de voz' })
  @IsOptional()
  @IsBoolean()
  allowVoiceInput?: boolean;

  @ApiPropertyOptional({ description: 'Mostrar indicador de escritura' })
  @IsOptional()
  @IsBoolean()
  showTypingIndicator?: boolean;

  @ApiPropertyOptional({ description: 'Reproducir sonido de notificación' })
  @IsOptional()
  @IsBoolean()
  playNotificationSound?: boolean;

  @ApiPropertyOptional({ description: 'Tracking de eventos' })
  @IsOptional()
  @IsBoolean()
  trackEvents?: boolean;

  @ApiPropertyOptional({ description: 'ID de Google Analytics' })
  @IsOptional()
  @IsString()
  googleAnalyticsId?: string;
}

/**
 * DTO para crear configuración de widget
 */
export class CreateWidgetConfigDto {
  @ApiProperty({ description: 'ID del bot asociado' })
  @IsString()
  botId: string;

  @ApiProperty({ description: 'Nombre de la configuración' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Tema', type: WidgetThemeDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetThemeDto)
  theme?: WidgetThemeDto;

  @ApiPropertyOptional({ description: 'Layout', type: WidgetLayoutDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetLayoutDto)
  layout?: WidgetLayoutDto;

  @ApiPropertyOptional({ description: 'Branding', type: WidgetBrandingDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBrandingDto)
  branding?: WidgetBrandingDto;

  @ApiPropertyOptional({ description: 'Comportamiento', type: WidgetBehaviorDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBehaviorDto)
  behavior?: WidgetBehaviorDto;

  @ApiPropertyOptional({ description: 'Habilitado', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Metadatos libres', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * DTO para actualizar configuración de widget
 */
export class UpdateWidgetConfigDto {
  @ApiPropertyOptional({ description: 'Nombre de la configuración' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Tema', type: WidgetThemeDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetThemeDto)
  theme?: WidgetThemeDto;

  @ApiPropertyOptional({ description: 'Layout', type: WidgetLayoutDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetLayoutDto)
  layout?: WidgetLayoutDto;

  @ApiPropertyOptional({ description: 'Branding', type: WidgetBrandingDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBrandingDto)
  branding?: WidgetBrandingDto;

  @ApiPropertyOptional({ description: 'Comportamiento', type: WidgetBehaviorDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBehaviorDto)
  behavior?: WidgetBehaviorDto;

  @ApiPropertyOptional({ description: 'Habilitado' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Metadatos libres', type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * DTO para generar preview
 */
export class GeneratePreviewDto {
  @ApiPropertyOptional({ description: 'Horas de expiración del preview', minimum: 1, maximum: 24 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(24)
  expirationHours?: number;
}