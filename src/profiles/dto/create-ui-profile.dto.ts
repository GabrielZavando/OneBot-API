import { 
  IsString, 
  IsOptional, 
  IsBoolean, 
  IsObject,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsIn,
  IsNumber,
  Min,
  Max,
  IsHexColor,
  ValidateNested
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { WidgetTheme } from '../../core/constants';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UiConfigDto {
  @ApiProperty({ description: 'Tema del widget', enum: ['light', 'dark', 'auto'], default: 'light' })
  @IsIn(['light', 'dark', 'auto'], { message: 'theme debe ser light, dark o auto' })
  theme: WidgetTheme = 'light';

  @ApiPropertyOptional({ description: 'Color primario en formato HEX', example: '#007bff' })
  @IsOptional()
  @IsString()
  @IsHexColor({ message: 'primaryColor debe ser un color hexadecimal válido' })
  primaryColor?: string = '#007bff';

  @ApiPropertyOptional({ description: 'Color de fondo en formato HEX', example: '#ffffff' })
  @IsOptional()
  @IsString()
  @IsHexColor({ message: 'backgroundColor debe ser un color hexadecimal válido' })
  backgroundColor?: string = '#ffffff';

  @ApiPropertyOptional({ description: 'Familia tipográfica', maxLength: 50, example: 'Arial, sans-serif' })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'fontFamily no puede superar los 50 caracteres' })
  @Transform(({ value }) => value?.trim())
  fontFamily?: string = 'Arial, sans-serif';

  @ApiPropertyOptional({ description: 'Radio de borde en px', default: 8, minimum: 0, maximum: 50 })
  @IsOptional()
  @IsNumber({}, { message: 'borderRadius debe ser un número' })
  @Min(0, { message: 'borderRadius debe ser mayor o igual a 0' })
  @Max(50, { message: 'borderRadius no puede superar 50px' })
  @Transform(({ value }) => value ? Number(value) : 8)
  borderRadius?: number = 8;

  @ApiPropertyOptional({ description: 'Posición del widget', enum: ['bottom-right', 'bottom-left', 'top-right', 'top-left'], default: 'bottom-right' })
  @IsOptional()
  @IsIn(['bottom-right', 'bottom-left', 'top-right', 'top-left'], { 
    message: 'position debe ser bottom-right, bottom-left, top-right o top-left' 
  })
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' = 'bottom-right';

  @ApiPropertyOptional({ description: 'Tamaño del widget', enum: ['small', 'medium', 'large'], default: 'medium' })
  @IsOptional()
  @IsIn(['small', 'medium', 'large'], { message: 'size debe ser small, medium o large' })
  size?: 'small' | 'medium' | 'large' = 'medium';

  @ApiPropertyOptional({ description: 'Mensaje de bienvenida', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'welcomeMessage no puede superar los 200 caracteres' })
  @Transform(({ value }) => value?.trim())
  welcomeMessage?: string = '¡Hola! ¿En qué puedo ayudarte?';

  @ApiPropertyOptional({ description: 'Placeholder del input', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'placeholder no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  placeholder?: string = 'Escribe tu mensaje...';

  @ApiPropertyOptional({ description: 'Mostrar indicador de escritura', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true;
  })
  enableTyping?: boolean = true;

  @ApiPropertyOptional({ description: 'Habilitar sonido de notificación', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true;
  })
  enableSound?: boolean = true;

  @ApiPropertyOptional({ description: 'CSS personalizado', maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'customCss no puede superar los 2000 caracteres' })
  customCss?: string = '';

  // Permitir propiedades adicionales
  [key: string]: any;
}

export class CreateUiProfileDto {
  @ApiProperty({ description: 'Nombre del perfil UI', example: 'Widget Light - Landing' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  name: string;

  @ApiPropertyOptional({ description: 'Descripción del perfil', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La descripción no puede superar los 500 caracteres' })
  @Transform(({ value }) => value?.trim())
  description?: string = '';

  @ApiProperty({ description: 'Configuración del widget', type: UiConfigDto })
  @IsObject()
  @ValidateNested()
  @Type(() => UiConfigDto)
  config: UiConfigDto;

  @ApiPropertyOptional({ description: 'Si el perfil está activo', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true;
  })
  isActive?: boolean = true;
}