import { IsString, IsOptional, IsBoolean, IsObject } from 'class-validator';
import { WidgetTheme } from '../../core/constants';

export class CreateUiProfileDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsObject()
  config: {
    theme: WidgetTheme;
    primaryColor?: string;
    backgroundColor?: string;
    fontFamily?: string;
    borderRadius?: number;
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    size?: 'small' | 'medium' | 'large';
    welcomeMessage?: string;
    placeholder?: string;
    enableTyping?: boolean;
    enableSound?: boolean;
    customCss?: string;
    [key: string]: any;
  };

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}