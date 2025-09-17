import { IsString, IsBoolean, IsNumber, IsOptional, IsObject, IsIn, IsUrl, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO para configuración de tema
 */
export class WidgetThemeDto {
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @IsOptional()
  @IsString()
  secondaryColor?: string;

  @IsOptional()
  @IsString()
  backgroundColor?: string;

  @IsOptional()
  @IsString()
  textColor?: string;

  @IsOptional()
  @IsString()
  userMessageColor?: string;

  @IsOptional()
  @IsString()
  botMessageColor?: string;

  @IsOptional()
  @IsString()
  userTextColor?: string;

  @IsOptional()
  @IsString()
  botTextColor?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  borderRadius?: number;

  @IsOptional()
  @IsIn(['none', 'small', 'medium', 'large'])
  shadowLevel?: 'none' | 'small' | 'medium' | 'large';

  @IsOptional()
  @IsString()
  fontFamily?: string;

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
  @IsOptional()
  @IsIn(['bottom-right', 'bottom-left', 'top-right', 'top-left'])
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(200)
  offsetX?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(200)
  offsetY?: number;

  @IsOptional()
  @IsNumber()
  @Min(250)
  @Max(600)
  width?: number;

  @IsOptional()
  @IsNumber()
  @Min(300)
  @Max(800)
  height?: number;

  @IsOptional()
  @IsNumber()
  @Min(40)
  @Max(100)
  triggerSize?: number;

  @IsOptional()
  @IsNumber()
  @Min(320)
  @Max(1024)
  mobileBreakpoint?: number;

  @IsOptional()
  @IsString()
  mobileWidth?: string;

  @IsOptional()
  @IsString()
  mobileHeight?: string;
}

/**
 * DTO para configuración de branding
 */
export class WidgetBrandingDto {
  @IsOptional()
  @IsUrl()
  companyLogo?: string;

  @IsOptional()
  @IsUrl()
  botAvatar?: string;

  @IsOptional()
  @IsString()
  welcomeMessage?: string;

  @IsOptional()
  @IsString()
  triggerText?: string;

  @IsOptional()
  @IsString()
  inputPlaceholder?: string;

  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @IsOptional()
  @IsString()
  contactEmail?: string;

  @IsOptional()
  @IsUrl()
  privacyPolicyUrl?: string;

  @IsOptional()
  @IsUrl()
  termsOfServiceUrl?: string;
}

/**
 * DTO para configuración de comportamiento
 */
export class WidgetBehaviorDto {
  @IsOptional()
  @IsBoolean()
  autoOpen?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(60)
  autoOpenDelay?: number;

  @IsOptional()
  @IsBoolean()
  rememberConversation?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(1440)
  sessionTimeout?: number;

  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(1000)
  maxMessagesPerSession?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(60)
  rateLimitPerMinute?: number;

  @IsOptional()
  @IsBoolean()
  allowFileUpload?: boolean;

  @IsOptional()
  @IsBoolean()
  allowVoiceInput?: boolean;

  @IsOptional()
  @IsBoolean()
  showTypingIndicator?: boolean;

  @IsOptional()
  @IsBoolean()
  playNotificationSound?: boolean;

  @IsOptional()
  @IsBoolean()
  trackEvents?: boolean;

  @IsOptional()
  @IsString()
  googleAnalyticsId?: string;
}

/**
 * DTO para crear configuración de widget
 */
export class CreateWidgetConfigDto {
  @IsString()
  botId: string;

  @IsString()
  name: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetThemeDto)
  theme?: WidgetThemeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetLayoutDto)
  layout?: WidgetLayoutDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBrandingDto)
  branding?: WidgetBrandingDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBehaviorDto)
  behavior?: WidgetBehaviorDto;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * DTO para actualizar configuración de widget
 */
export class UpdateWidgetConfigDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetThemeDto)
  theme?: WidgetThemeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetLayoutDto)
  layout?: WidgetLayoutDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBrandingDto)
  branding?: WidgetBrandingDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => WidgetBehaviorDto)
  behavior?: WidgetBehaviorDto;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * DTO para generar preview
 */
export class GeneratePreviewDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(24)
  expirationHours?: number;
}